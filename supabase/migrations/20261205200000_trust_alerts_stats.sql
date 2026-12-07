-- Sécurité et nouvelles fonctions : carte de test réservée aux administrateurs, photos hébergées sur Ophir Club uniquement,
-- numéros protégés, badge vérifié, vitrines d'agence, alertes acheteurs, statistiques avancées, plans et visite 3D, carte.

-- 1. Carte de test : seulement pour les administrateurs du site
create or replace function public.simulate_card_payment(order_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
begin
  if not public.payment_test_mode() then raise exception 'MODE_TEST_INACTIF'; end if;
  if not public.is_admin() then raise exception 'RESERVE_ADMIN'; end if;
  if not public.can_manage() then raise exception 'DROIT_INSUFFISANT'; end if;
  select * into o from public.orders where id = order_id;
  if o.id is null or o.owner_id <> public.acting_owner() or o.status <> 'en attente' then raise exception 'Commande introuvable ou déjà traitée'; end if;
  update public.orders set method = 'carte' where id = o.id;
  perform public.activate_order(o.id);
end $$;

-- 2. Annonces : plans, visite 3D, position sur la carte
alter table public.listings
  add column if not exists plans text[] not null default '{}' check (cardinality(plans) <= 10),
  add column if not exists tour_url text check (tour_url is null or (char_length(tour_url) <= 500 and tour_url ~ '^https://(my\.matterport\.com/show/|kuula\.co/share/|www\.cloudpano\.com/tours/|tour\.panoee\.net/|app\.lapentor\.com/|www\.3dvista\.com/)')),
  add column if not exists lat double precision check (lat between -90 and 90),
  add column if not exists lng double precision check (lng between -180 and 180);
grant insert (plans, tour_url, lat, lng) on public.listings to authenticated;
grant update (plans, tour_url, lat, lng) on public.listings to authenticated;

-- Photos et plans : uniquement des fichiers envoyés sur Ophir Club, dans le dossier du vendeur
create or replace function public.listings_media_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  prefix text := 'https://apluidqufaadstaenhhz.supabase.co/storage/v1/object/public/listing-photos/' || new.owner_id::text || '/';
  u text;
begin
  if new.owner_id is null then return new; end if; -- annonces de démonstration du site
  foreach u in array coalesce(new.images, '{}') || coalesce(new.plans, '{}') loop
    if left(u, length(prefix)) <> prefix or u ~ '[\s"<>]' then raise exception 'PHOTO_EXTERNE'; end if;
  end loop;
  return new;
end $$;
drop trigger if exists listings_media_guard on public.listings;
create trigger listings_media_guard before insert or update of images, plans, owner_id on public.listings
  for each row execute function public.listings_media_guard();
-- Photos venant d'autres sites déjà enregistrées par des membres : retirées
update public.listings l set images = coalesce((select array_agg(u) from unnest(l.images) u
  where left(u, length('https://apluidqufaadstaenhhz.supabase.co/storage/v1/object/public/listing-photos/' || l.owner_id::text || '/'))
      = 'https://apluidqufaadstaenhhz.supabase.co/storage/v1/object/public/listing-photos/' || l.owner_id::text || '/'), '{}')
where l.owner_id is not null;
-- Plans : PNG accepté sans perte (traits nets) ; taille max 10 Mo déjà fixée sur le dossier

-- 3. Profils : présentation de l'agence et badge vérifié
alter table public.profiles
  add column if not exists about text check (char_length(about) <= 2000),
  add column if not exists verified_at timestamptz;
grant update (about) on public.profiles to authenticated;

-- Le badge tombe si le nom ou le numéro d'immatriculation change (sauf par un administrateur)
create or replace function public.profiles_verified_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.verified_at is not null and not public.is_admin()
    and (new.company is distinct from old.company or new.registration_number is distinct from old.registration_number or new.role is distinct from old.role) then
    new.verified_at := null;
  end if;
  return new;
end $$;
drop trigger if exists profiles_verified_guard on public.profiles;
create trigger profiles_verified_guard before update on public.profiles for each row execute function public.profiles_verified_guard();

-- Annuaire : adresse de vitrine (slug), présentation, badge ; téléphone et e-mail ne sont plus lisibles directement
alter table public.agencies
  add column if not exists slug text unique,
  add column if not exists about text,
  add column if not exists verified_at timestamptz;

create or replace function public.slugify(t text) returns text
language sql immutable set search_path = '' as $$
  select trim(both '-' from regexp_replace(lower(translate(coalesce(t, ''),
    'ÀÁÂÃÄÅàáâãäåÈÉÊËèéêëÌÍÎÏìíîïÒÓÔÕÖòóôõöÙÚÛÜùúûüÇçÑñŸÿ’''', 'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNnYy  ')), '[^a-z0-9]+', '-', 'g'))
$$;

create or replace function public.sync_agency() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s text; n int := 1;
begin
  if new.role in ('Agence immobilière', 'Concessionnaire automobile') and coalesce(new.company, '') <> '' then
    s := nullif(public.slugify(new.company), '');
    if s is null then s := 'agence'; end if;
    while exists (select 1 from public.agencies a where a.slug = (case when n = 1 then s else s || '-' || n end) and a.owner_id <> new.id) loop n := n + 1; end loop;
    if n > 1 then s := s || '-' || n; end if;
    insert into public.agencies (owner_id, name, category, city, country, phone, email, website, logo_url, slug, about, verified_at)
    values (new.id, new.company, case when new.role = 'Agence immobilière' then 'Immobilier' else 'Automobiles' end,
      coalesce(new.city, ''), coalesce(new.country, ''), new.phone, (select email from auth.users where id = new.id), new.website, new.logo_url,
      s, new.about, new.verified_at)
    on conflict (owner_id) do update set name = excluded.name, category = excluded.category, city = excluded.city,
      country = excluded.country, phone = excluded.phone, website = excluded.website, logo_url = excluded.logo_url,
      about = excluded.about, verified_at = excluded.verified_at,
      slug = coalesce(public.agencies.slug, excluded.slug);
  end if;
  return new;
end $$;
update public.profiles set updated_at = updated_at where role in ('Agence immobilière', 'Concessionnaire automobile');

revoke select on public.agencies from anon, authenticated;
grant select (id, name, category, city, country, website, listings_count, published, created_at, owner_id, logo_url, slug, about, verified_at)
  on public.agencies to anon, authenticated;

-- 4. Numéros : affichés seulement à un visiteur connecté, 30 numéros par jour au plus, chaque affichage est compté
create table if not exists public.listing_daily_stats (
  listing_id text not null references public.listings on delete cascade,
  day date not null default current_date,
  views int not null default 0,
  reveals int not null default 0,
  primary key (listing_id, day)
);
alter table public.listing_daily_stats enable row level security;
revoke all on public.listing_daily_stats from anon, authenticated;

create table if not exists public.phone_reveals (
  user_id uuid not null references auth.users on delete cascade,
  listing_id text,
  agency_id bigint,
  created_at timestamptz not null default now()
);
create index if not exists phone_reveals_user on public.phone_reveals (user_id, created_at);
alter table public.phone_reveals enable row level security;
revoke all on public.phone_reveals from anon, authenticated;

create or replace function public.reveal_seller_phone(listing text) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); ph text; own uuid;
begin
  if uid is null then raise exception 'CONNEXION_REQUISE'; end if;
  select l.owner_id, p.phone into own, ph from public.listings l join public.profiles p on p.id = l.owner_id
    where l.id = listing and l.status = 'published' and public.listing_is_live(l.owner_id, l.paid_until);
  if ph is null then return null; end if;
  if own <> public.acting_owner() then
    if (select count(*) from public.phone_reveals where user_id = uid and created_at > now() - interval '1 day') >= 30 then raise exception 'TROP_DE_NUMEROS'; end if;
    insert into public.phone_reveals (user_id, listing_id) values (uid, listing);
    insert into public.listing_daily_stats (listing_id, day, reveals) values (listing, current_date, 1)
      on conflict (listing_id, day) do update set reveals = public.listing_daily_stats.reveals + 1;
  end if;
  return ph;
end $$;

create or replace function public.reveal_agency_phone(agency bigint) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); ph text;
begin
  if uid is null then raise exception 'CONNEXION_REQUISE'; end if;
  select a.phone into ph from public.agencies a where a.id = agency and a.published;
  if ph is null then return null; end if;
  if (select count(*) from public.phone_reveals where user_id = uid and created_at > now() - interval '1 day') >= 30 then raise exception 'TROP_DE_NUMEROS'; end if;
  insert into public.phone_reveals (user_id, agency_id) values (uid, agency);
  return ph;
end $$;

-- Vendeur d'une annonce : plus de numéro en clair ; badge, vitrine
create or replace function public.listing_seller(listing text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'name', case when p.role in ('Agence immobilière', 'Concessionnaire automobile') and coalesce(p.company, '') <> '' then p.company
                 else nullif(trim(split_part(coalesce(p.full_name, ''), ' ', 1) || ' ' || coalesce(left(nullif(split_part(coalesce(p.full_name, ''), ' ', 2), ''), 1) || '.', '')), '') end,
    'role', p.role, 'city', p.city, 'country', p.country, 'since', p.created_at,
    'has_phone', coalesce(p.phone, '') <> '',
    'verified', p.verified_at is not null,
    'avatar', p.avatar_url,
    'logo', case when p.role in ('Agence immobilière', 'Concessionnaire automobile') then p.logo_url end,
    'listings', (select count(*) from public.listings x where x.owner_id = l.owner_id and x.status = 'published' and public.listing_is_live(x.owner_id, x.paid_until)),
    'agency', (select a.id from public.agencies a where a.owner_id = l.owner_id and a.published),
    'slug', (select a.slug from public.agencies a where a.owner_id = l.owner_id and a.published)
  )
  from public.listings l join public.profiles p on p.id = l.owner_id
  where l.id = listing and l.status = 'published' and public.listing_is_live(l.owner_id, l.paid_until)
$$;

drop function if exists public.seller_logos();
create function public.seller_logos() returns table(owner_id uuid, name text, logo text, verified boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.company, p.logo_url, p.verified_at is not null from public.profiles p
  where p.role in ('Agence immobilière', 'Concessionnaire automobile') and (p.logo_url is not null or p.verified_at is not null)
    and exists (select 1 from public.listings l where l.owner_id = p.id and l.status = 'published')
$$;
grant execute on function public.seller_logos() to anon, authenticated;

-- 5. Vérification des agences : documents privés, contrôlés par l'administration
create table if not exists public.verification_requests (
  id bigserial primary key,
  owner_id uuid not null default public.acting_owner() references auth.users on delete cascade,
  files text[] not null check (cardinality(files) between 1 and 6),
  note text check (char_length(note) <= 1000),
  status text not null default 'en_attente' check (status in ('en_attente', 'approuvee', 'refusee')),
  admin_note text check (char_length(admin_note) <= 1000),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
alter table public.verification_requests enable row level security;
revoke all on public.verification_requests from anon, authenticated;
grant select on public.verification_requests to authenticated;
grant insert (files, note) on public.verification_requests to authenticated;
create policy "Le pro voit ses demandes de vérification" on public.verification_requests for select to authenticated
  using (owner_id = (select public.acting_owner()) and (select public.can_manage()));
create policy "Le pro demande la vérification" on public.verification_requests for insert to authenticated
  with check (owner_id = (select public.acting_owner()) and (select public.can_manage()) and status = 'en_attente'
    and exists (select 1 from public.profiles p where p.id = verification_requests.owner_id and p.role in ('Agence immobilière', 'Concessionnaire automobile')));
-- les fichiers doivent être dans le dossier privé du compte
create or replace function public.verification_files_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare f text;
begin
  -- une seule demande en attente à la fois (vérifié ici : une règle d'accès ne peut pas relire sa propre table)
  if exists (select 1 from public.verification_requests v where v.owner_id = new.owner_id and v.status = 'en_attente') then
    raise exception 'DEMANDE_EN_COURS';
  end if;
  foreach f in array new.files loop
    if split_part(f, '/', 1) <> new.owner_id::text or f ~ '\.\.' then raise exception 'FICHIER_INVALIDE'; end if;
  end loop;
  return new;
end $$;
drop trigger if exists verification_files_guard on public.verification_requests;
create trigger verification_files_guard before insert on public.verification_requests for each row execute function public.verification_files_guard();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('verification-docs', 'verification-docs', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy "Le pro dépose ses justificatifs" on storage.objects for insert to authenticated
  with check (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = (select public.acting_owner())::text and (select public.can_manage()));
create policy "Justificatifs lisibles par leur titulaire et l'administration" on storage.objects for select to authenticated
  using (bucket_id = 'verification-docs' and (((storage.foldername(name))[1] = (select public.acting_owner())::text and (select public.can_manage())) or (select public.is_admin())));

create or replace function public.admin_verifications() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return coalesce((select json_agg(r order by (r.status = 'en_attente') desc, r.created_at desc) from (
    select v.*, u.email as owner_email, p.company, p.full_name, p.role, p.registration_number, p.country, p.city, p.address, p.website, p.verified_at
    from public.verification_requests v join public.profiles p on p.id = v.owner_id left join auth.users u on u.id = v.owner_id) r), '[]');
end $$;

create or replace function public.admin_decide_verification(request bigint, approve boolean, decision_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.verification_requests;
begin
  perform public.admin_guard();
  select * into v from public.verification_requests where id = request;
  if v.id is null then raise exception 'Demande introuvable'; end if;
  update public.verification_requests set status = case when approve then 'approuvee' else 'refusee' end,
    admin_note = nullif(trim(decision_note), ''), decided_at = now() where id = request;
  update public.profiles set verified_at = case when approve then now() else null end where id = v.owner_id;
end $$;

create or replace function public.admin_set_verified(member uuid, verified boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  update public.profiles set verified_at = case when verified then coalesce(verified_at, now()) end where id = member;
end $$;

-- 6. Alertes acheteurs : recherches enregistrées, e-mail quand une annonce correspondante est publiée
create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('immobilier', 'automobiles', 'location-vacances', 'location-vehicules')),
  criteria jsonb not null default '{}' check (pg_column_size(criteria) < 2000),
  label text not null check (char_length(label) between 1 and 200),
  token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  last_sent_at timestamptz
);
create index if not exists saved_searches_user on public.saved_searches (user_id);
alter table public.saved_searches enable row level security;
revoke all on public.saved_searches from anon, authenticated;
grant select, delete on public.saved_searches to authenticated;
grant insert (kind, criteria, label) on public.saved_searches to authenticated;
create policy "Chacun voit ses alertes" on public.saved_searches for select to authenticated using (user_id = (select auth.uid()));
create policy "Chacun crée ses alertes" on public.saved_searches for insert to authenticated with check (user_id = (select auth.uid()));
-- 20 alertes au plus par compte (vérifié par un déclencheur : une règle d'accès ne peut pas relire sa propre table)
create or replace function public.saved_searches_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.saved_searches s where s.user_id = new.user_id) >= 20 then raise exception 'TROP_D_ALERTES'; end if;
  return new;
end $$;
drop trigger if exists saved_searches_guard on public.saved_searches;
create trigger saved_searches_guard before insert on public.saved_searches for each row execute function public.saved_searches_guard();
revoke execute on function public.saved_searches_guard() from public, anon, authenticated;
create policy "Chacun supprime ses alertes" on public.saved_searches for delete to authenticated using (user_id = (select auth.uid()));

-- Désinscription depuis le lien de l'e-mail (sans connexion)
create or replace function public.unsubscribe_alert(alert_token uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from public.saved_searches where token = alert_token;
  get diagnostics n = row_count;
  return n > 0;
end $$;
grant execute on function public.unsubscribe_alert(uuid) to anon, authenticated;

-- Prix d'une annonce en FCFA (mêmes taux que le site)
create or replace function public.price_xof(amount numeric, cur text) returns numeric
language sql immutable set search_path = '' as $$
  select amount * case cur when 'EUR' then 655.957 when 'USD' then 606.5 when 'MAD' then 60.65 else 1 end
$$;

-- Envoi des alertes : appelé chaque jour par le serveur du site avec un secret partagé
insert into public.app_settings (key, value) values ('alerts_secret_sha256', 'null') on conflict (key) do nothing;
create or replace function public.alerts_check_secret(secret text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if secret is null or length(secret) < 32 or encode(sha256(convert_to(secret, 'UTF8')), 'hex')
     is distinct from (select value #>> '{}' from public.app_settings where key = 'alerts_secret_sha256') then
    raise exception 'SECRET_INVALIDE';
  end if;
end $$;

create or replace function public.alerts_due(secret text) returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.alerts_check_secret(secret);
  return coalesce((select json_agg(a) from (
    select s.id, s.label, s.kind, s.token, u.email, p.full_name,
      (select json_agg(m) from (
        select l.id, l.title, l.place, l.country, l.amount, l.cur, l.images[1] as image
        from public.listings l
        where l.kind = s.kind and l.status = 'published' and public.listing_is_live(l.owner_id, l.paid_until)
          and l.created_at > coalesce(s.last_sent_at, s.created_at)
          and (s.criteria ->> 'country' is null or l.country = s.criteria ->> 'country')
          and (s.criteria ->> 'dest' is null or l.dest = s.criteria ->> 'dest')
          and (s.criteria ->> 'type' is null or l.type = s.criteria ->> 'type')
          and (s.criteria ->> 'brand' is null or l.brand = s.criteria ->> 'brand')
          and (s.criteria ->> 'beds' is null or coalesce(l.beds, 0) >= (s.criteria ->> 'beds')::int)
          and (s.criteria ->> 'min' is null or public.price_xof(l.amount, l.cur) >= (s.criteria ->> 'min')::numeric)
          and (s.criteria ->> 'max' is null or public.price_xof(l.amount, l.cur) <= (s.criteria ->> 'max')::numeric)
          and (s.criteria ->> 'q' is null or (l.title || ' ' || l.place || ' ' || l.country || ' ' || coalesce(l.brand, '')) ilike '%' || (s.criteria ->> 'q') || '%')
        order by l.created_at desc limit 6) m) as listings
    from public.saved_searches s join auth.users u on u.id = s.user_id left join public.profiles p on p.id = s.user_id
    where u.email_confirmed_at is not null) a where a.listings is not null), '[]');
end $$;

create or replace function public.alerts_mark_sent(secret text, ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.alerts_check_secret(secret);
  update public.saved_searches set last_sent_at = now() where id = any(ids);
end $$;
grant execute on function public.alerts_due(text), public.alerts_mark_sent(text, uuid[]) to anon;

-- 7. Statistiques : vues par jour (en plus du total), demandes, numéros affichés
create or replace function public.count_listing_view(listing text) returns void
language plpgsql security definer set search_path = '' as $$
declare fp text := coalesce(public.client_fingerprint(), 'inconnu');
begin
  if exists (select 1 from public.listing_view_log where listing_id = listing and ip_hash = fp and seen_at > now() - interval '30 minutes') then return; end if;
  insert into public.listing_view_log (listing_id, ip_hash, seen_at) values (listing, fp, now())
  on conflict (listing_id, ip_hash) do update set seen_at = excluded.seen_at;
  update public.listings set views = views + 1 where id = listing and status = 'published';
  if found then
    insert into public.listing_daily_stats (listing_id, day, views) values (listing, current_date, 1)
      on conflict (listing_id, day) do update set views = public.listing_daily_stats.views + 1;
  end if;
end $$;

-- Statistiques avancées : Prestige (90 jours) et Élite (12 mois)
create or replace function public.pro_stats(period int) returns json
language plpgsql stable security definer set search_path = '' as $$
declare
  own uuid := public.acting_owner();
  pl text;
  maxd int;
  since date;
begin
  select case when p.plan_until > now() then p.plan end into pl from public.profiles p where p.id = own;
  maxd := case pl when 'elite' then 365 when 'prestige' then 90 else 0 end;
  if maxd = 0 then raise exception 'STATS_RESERVEES'; end if;
  since := current_date - least(greatest(coalesce(period, 30), 7), maxd) + 1;
  return json_build_object(
    'plan', pl, 'max_days', maxd, 'since', since,
    'days', (select json_agg(d order by d.day) from (
      select g.day::date as day,
        coalesce((select sum(s.views) from public.listing_daily_stats s join public.listings l on l.id = s.listing_id where l.owner_id = own and s.day = g.day::date), 0) as views,
        coalesce((select sum(s.reveals) from public.listing_daily_stats s join public.listings l on l.id = s.listing_id where l.owner_id = own and s.day = g.day::date), 0) as reveals,
        (select count(*) from public.listing_messages m join public.listings l on l.id = m.listing_id where l.owner_id = own and m.created_at::date = g.day::date) as leads
      from generate_series(since, current_date, interval '1 day') g(day)) d),
    'listings', (select json_agg(x order by x.views desc) from (
      select l.id, l.title, l.place, l.kind, l.country, l.status,
        coalesce((select sum(s.views) from public.listing_daily_stats s where s.listing_id = l.id and s.day >= since), 0) as views,
        coalesce((select sum(s.reveals) from public.listing_daily_stats s where s.listing_id = l.id and s.day >= since), 0) as reveals,
        (select count(*) from public.listing_messages m where m.listing_id = l.id and m.created_at::date >= since) as leads,
        (select round(avg(t.v)) from (select coalesce(sum(s.views), 0) as v from public.listings o left join public.listing_daily_stats s on s.listing_id = o.id and s.day >= since
            where o.kind = l.kind and o.country = l.country and o.status = 'published' and o.id <> l.id group by o.id) t) as market_views
      from public.listings l where l.owner_id = own) x)
  );
end $$;
grant execute on function public.pro_stats(int) to authenticated;

-- 8. Formules : chaque niveau apporte davantage
--    Essentiel : 10 annonces, 2 membres · Prestige : 30 annonces, 5 membres, 2 « En tête »/mois, statistiques avancées 90 jours
--    Élite : illimité, membres illimités, 4 « En tête » + 1 « À la une »/mois, statistiques 12 mois et export, en tête de l'annuaire
create or replace function public.team_limit(p text) returns int
language sql immutable set search_path = '' as $$
  select case p when 'essentiel' then 2 when 'prestige' then 5 when 'elite' then null else 1 end
$$;
create or replace function public.plan_credits(p text, product text) returns int
language sql immutable set search_path = '' as $$
  select case
    when p = 'prestige' and product = 'top' then 2
    when p = 'elite' and product = 'top' then 4
    when p = 'elite' and product = 'une' then 1
    else 0 end
$$;

-- Annuaire : Élite en tête
create or replace function public.agency_ranks() returns table(agency_id bigint, elite boolean)
language sql stable security definer set search_path = '' as $$
  select a.id, (p.plan = 'elite' and p.plan_until > now()) from public.agencies a join public.profiles p on p.id = a.owner_id where a.published
$$;
grant execute on function public.agency_ranks() to anon, authenticated;

-- Compte : badge
create or replace function public.my_account() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'owner', public.acting_owner(),
    'team_role', public.team_role(),
    'seller', public.can_sell(),
    'company', (select coalesce(p.company, p.full_name) from public.profiles p where p.id = public.acting_owner()),
    'owner_role', (select p.role from public.profiles p where p.id = public.acting_owner()),
    'avatar', (select p.avatar_url from public.profiles p where p.id = auth.uid()),
    'verified', (select p.verified_at is not null from public.profiles p where p.id = public.acting_owner()),
    'admin', public.is_admin()
  )
$$;

-- Administration : membres avec badge
create or replace function public.admin_members() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return coalesce((select json_agg(r order by r.created_at desc) from (
    select p.id, u.email, p.full_name, p.role, p.company, p.phone, p.country, p.city, p.plan, p.plan_until, p.created_at,
      p.suspended_at, p.verified_at, u.last_sign_in_at, u.email_confirmed_at is not null as confirmed, p.avatar_url, p.logo_url,
      (select count(*) from public.listings l where l.owner_id = p.id) as listings,
      (select count(*) from public.listings l where l.owner_id = p.id and l.status = 'published') as published,
      (select count(*) from public.team_members t where t.owner_id = p.id) as team,
      (select o.email from public.team_members t join auth.users o on o.id = t.owner_id where t.user_id = p.id) as member_of,
      exists (select 1 from public.admin_emails a where a.email = lower(u.email)) as admin
    from public.profiles p join auth.users u on u.id = p.id) r), '[]');
end $$;

create or replace function public.admin_verifications_pending() returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.verification_requests where status = 'en_attente'
$$;
revoke execute on function public.admin_verifications_pending() from public, anon, authenticated;

create or replace function public.admin_stats() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return json_build_object(
    'members', (select json_object_agg(role, n) from (select role, count(*) n from public.profiles group by role) x),
    'members_total', (select count(*) from public.profiles),
    'members_week', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'listings', (select json_object_agg(status, n) from (select status, count(*) n from public.listings group by status) x),
    'listings_kind', (select json_object_agg(kind, n) from (select kind, count(*) n from public.listings where status = 'published' group by kind) x),
    'plans', (select json_object_agg(plan, n) from (select plan, count(*) n from public.profiles where plan is not null and plan_until > now() group by plan) x),
    'plans_expiring', (select count(*) from public.profiles where plan is not null and plan_until between now() and now() + interval '7 days'),
    'revenue_month', (select coalesce(sum(amount), 0) from public.orders where status = 'payée' and paid_at >= date_trunc('month', now())),
    'revenue_total', (select coalesce(sum(amount), 0) from public.orders where status = 'payée'),
    'orders_pending', (select count(*) from public.orders where status = 'en attente'),
    'messages_new', (select count(*) from public.contact_messages where status = 'nouveau'),
    'requests_week', (select count(*) from public.listing_messages where created_at > now() - interval '7 days'),
    'newsletter', (select count(*) from public.newsletter_subscribers),
    'verifications', public.admin_verifications_pending(),
    'alerts', (select count(*) from public.saved_searches),
    'payment_test', public.payment_test_mode()
  );
end $$;

-- Droits d'exécution
revoke execute on function public.listings_media_guard(), public.profiles_verified_guard(), public.verification_files_guard(), public.alerts_check_secret(text) from public, anon, authenticated;
revoke execute on function public.reveal_seller_phone(text), public.reveal_agency_phone(bigint) from public, anon;
grant execute on function public.reveal_seller_phone(text), public.reveal_agency_phone(bigint) to authenticated;
revoke execute on function public.admin_verifications(), public.admin_decide_verification(bigint, boolean, text), public.admin_set_verified(uuid, boolean) from public, anon;
grant execute on function public.admin_verifications(), public.admin_decide_verification(bigint, boolean, text), public.admin_set_verified(uuid, boolean) to authenticated;

-- 9. Factures : une facture numérotée pour chaque commande payée (formules, publications, mises en avant)
create sequence if not exists public.invoice_seq;
create table if not exists public.invoices (
  id bigserial primary key,
  number text not null unique,
  order_id uuid not null unique references public.orders on delete restrict,
  owner_id uuid not null references auth.users on delete cascade,
  issued_at timestamptz not null default now(),
  buyer jsonb not null,
  label text not null,
  period_from date,
  period_to date,
  amount numeric not null,
  cur text not null default 'XOF',
  method text
);
alter table public.invoices enable row level security;
revoke all on public.invoices from anon, authenticated;
grant select on public.invoices to authenticated;
create policy "Le titulaire et l'administration voient les factures" on public.invoices for select to authenticated
  using ((owner_id = (select public.acting_owner()) and (select public.can_manage())) or (select public.is_admin()));

create or replace function public.create_invoice(o public.orders) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.profiles; em text; lbl text; t text;
begin
  if exists (select 1 from public.invoices where order_id = o.id) then return; end if;
  select * into p from public.profiles where id = o.owner_id;
  select email into em from auth.users where id = o.owner_id;
  select title into t from public.listings where id = o.listing_id;
  lbl := case o.product
    when 'essentiel' then 'Formule Essentiel' when 'prestige' then 'Formule Prestige' when 'elite' then 'Formule Élite'
    when 'annonce' then 'Publication d’une annonce' when 'top' then 'Mise en avant « En tête des résultats »'
    when 'une' then 'Mise en avant « À la une »' when 'premium' then 'Mise en avant Premium' else o.product end
    || coalesce(' — ' || t, '');
  insert into public.invoices (number, order_id, owner_id, buyer, label, period_from, period_to, amount, cur, method)
  values ('OC-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.invoice_seq')::text, 6, '0'), o.id, o.owner_id,
    jsonb_build_object('name', coalesce(nullif(p.company, ''), p.full_name), 'contact', p.full_name, 'email', em, 'address', p.address,
      'city', p.city, 'country', p.country, 'registration_number', p.registration_number),
    lbl, current_date, current_date + o.days - 1, o.amount, o.cur, o.method);
end $$;
revoke execute on function public.create_invoice(public.orders) from public, anon, authenticated;

create or replace function public.activate_order(order_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  span interval;
begin
  select * into o from public.orders where id = order_id for update;
  if o.id is null or o.status <> 'en attente' then raise exception 'Commande introuvable ou déjà traitée'; end if;
  span := make_interval(days => o.days);
  update public.orders set status = 'payée', paid_at = now() where id = o.id returning * into o;
  if o.product = 'top' then
    update public.listings set top_until = greatest(coalesce(top_until, now()), now()) + span where id = o.listing_id;
  elsif o.product = 'une' then
    update public.listings set featured_until = greatest(coalesce(featured_until, now()), now()) + span where id = o.listing_id;
  elsif o.product = 'premium' then
    update public.listings set premium_until = greatest(coalesce(premium_until, now()), now()) + span where id = o.listing_id;
  elsif o.product = 'annonce' then
    update public.listings set paid_until = greatest(coalesce(paid_until, now()), now()) + span where id = o.listing_id;
    update public.listings set status = 'published' where id = o.listing_id and status in ('pending', 'draft', 'paused');
  else
    update public.profiles set
      plan_until = case when plan = o.product then greatest(coalesce(plan_until, now()), now()) + span else now() + span end,
      plan = o.product
    where id = o.owner_id;
  end if;
  if o.amount > 0 then perform public.create_invoice(o); end if;
end $$;
revoke execute on function public.activate_order(uuid) from public, anon, authenticated;
