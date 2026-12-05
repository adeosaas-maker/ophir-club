-- Campagnes publicitaires créées depuis l'espace pro.
-- Parcours : brouillon → en_etude (envoyée) → devis (prix fixé par Ophir Club) → payee (commande payée : diffusion aux dates prévues)
-- Autres statuts : suspendue, refusee, annulee. « Terminée » se déduit de la date de fin.

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default public.acting_owner() references auth.users on delete cascade,
  type text not null check (type in ('banniere', 'sponsorise', 'rubrique', 'habillage', 'video', 'stories', 'article', 'reseaux', 'tournage', 'programme')),
  name text not null check (char_length(name) between 2 and 120),
  brief text not null default '' check (char_length(brief) <= 4000),
  placements text[] not null default '{}' check (placements <@ array['accueil', 'categories']::text[]),
  kinds text[] not null default '{}' check (kinds <@ array['immobilier', 'automobiles', 'location-vacances', 'location-vehicules']::text[]),
  countries text[] not null default '{}' check (cardinality(countries) <= 60),
  start_date date,
  end_date date,
  budget numeric check (budget >= 0 and budget < 1e12),
  link_url text check (link_url is null or (link_url ~* '^https?://' and char_length(link_url) <= 500)),
  headline text check (char_length(headline) <= 90),
  body text check (char_length(body) <= 300),
  image_url text check (image_url is null or image_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/campaign-media/'),
  mobile_image_url text check (mobile_image_url is null or mobile_image_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/campaign-media/'),
  video_url text check (video_url is null or video_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/campaign-media/'),
  logo_url text check (logo_url is null or logo_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/campaign-media/'),
  listing_id text references public.listings on delete set null,
  status text not null default 'brouillon' check (status in ('brouillon', 'en_etude', 'devis', 'payee', 'suspendue', 'refusee', 'annulee')),
  quote_amount numeric check (quote_amount >= 0 and quote_amount < 1e12),
  quote_note text check (char_length(quote_note) <= 2000),
  views int not null default 0,
  clicks int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submitted_at timestamptz,
  paid_at timestamptz,
  check (end_date is null or start_date is null or end_date >= start_date)
);
create index if not exists campaigns_owner on public.campaigns (owner_id);
create index if not exists campaigns_live on public.campaigns (status, start_date, end_date);

alter table public.campaigns enable row level security;
revoke all on public.campaigns from anon, authenticated;
grant select, delete on public.campaigns to authenticated;
grant insert (type, name, brief, placements, kinds, countries, start_date, end_date, budget, link_url, headline, body, image_url, mobile_image_url, video_url, logo_url, listing_id)
  on public.campaigns to authenticated;
grant update (type, name, brief, placements, kinds, countries, start_date, end_date, budget, link_url, headline, body, image_url, mobile_image_url, video_url, logo_url, listing_id, updated_at)
  on public.campaigns to authenticated;

create policy "Le vendeur voit ses campagnes" on public.campaigns for select to authenticated
  using (owner_id = (select public.acting_owner()) and (select public.can_manage()));
create policy "Le vendeur crée une campagne" on public.campaigns for insert to authenticated
  with check (owner_id = (select public.acting_owner()) and (select public.can_sell()) and (select public.can_manage()) and status = 'brouillon');
create policy "Le vendeur modifie un brouillon" on public.campaigns for update to authenticated
  using (owner_id = (select public.acting_owner()) and (select public.can_manage()) and status = 'brouillon')
  with check (owner_id = (select public.acting_owner()) and status = 'brouillon');
create policy "Le vendeur supprime un brouillon" on public.campaigns for delete to authenticated
  using (owner_id = (select public.acting_owner()) and (select public.can_manage()) and status in ('brouillon', 'refusee', 'annulee'));

-- Annonce sponsorisée : l'annonce choisie doit appartenir au vendeur
create or replace function public.campaign_listing_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.listing_id is not null and not exists (select 1 from public.listings l where l.id = new.listing_id and l.owner_id = new.owner_id) then
    raise exception 'ANNONCE_INVALIDE';
  end if;
  return new;
end $$;
create trigger campaigns_listing_guard before insert or update of listing_id on public.campaigns
  for each row execute function public.campaign_listing_guard();

-- Visuels des campagnes (images et vidéos), rangés par compte
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('campaign-media', 'campaign-media', true, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4'])
on conflict (id) do nothing;
create policy "Le vendeur ajoute ses visuels de campagne" on storage.objects for insert to authenticated
  with check (bucket_id = 'campaign-media' and (storage.foldername(name))[1] = (select public.acting_owner())::text and (select public.can_manage()));
create policy "Le vendeur supprime ses visuels de campagne" on storage.objects for delete to authenticated
  using (bucket_id = 'campaign-media' and (storage.foldername(name))[1] = (select public.acting_owner())::text and (select public.can_manage()));

-- Envoi, retour en brouillon, annulation
create or replace function public.submit_campaign(campaign uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.campaigns;
begin
  select * into c from public.campaigns where id = campaign for update;
  if c.id is null or c.owner_id <> public.acting_owner() or not public.can_manage() then raise exception 'DROIT_INSUFFISANT'; end if;
  if c.status <> 'brouillon' then raise exception 'DEJA_ENVOYEE'; end if;
  if c.type in ('banniere', 'sponsorise', 'rubrique', 'habillage', 'video', 'stories') and (c.start_date is null or c.end_date is null) then raise exception 'DATES_REQUISES'; end if;
  if c.start_date is not null and c.start_date < current_date then raise exception 'DATE_PASSEE'; end if;
  update public.campaigns set status = 'en_etude', submitted_at = now(), updated_at = now() where id = c.id;
end $$;

create or replace function public.reopen_campaign(campaign uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.campaigns set status = 'brouillon', quote_amount = null, quote_note = null, updated_at = now()
  where id = campaign and owner_id = public.acting_owner() and public.can_manage() and status in ('en_etude', 'devis');
  update public.orders set status = 'annulée' where campaign_id = campaign and status = 'en attente';
end $$;

create or replace function public.cancel_campaign(campaign uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.campaigns set status = 'annulee', updated_at = now()
  where id = campaign and owner_id = public.acting_owner() and public.can_manage() and status in ('brouillon', 'en_etude', 'devis');
  update public.orders set status = 'annulée' where campaign_id = campaign and status = 'en attente';
end $$;

-- Commandes : produit « campagne », au prix du devis
alter table public.orders add column if not exists campaign_id uuid references public.campaigns on delete set null;
alter table public.orders alter column days drop not null;
alter table public.orders drop constraint orders_days_check;
alter table public.orders add constraint orders_days_check check ((product = 'campagne' and (days is null or days > 0)) or days in (7, 30, 90));
alter table public.orders drop constraint orders_product_check;
alter table public.orders add constraint orders_product_check check (product in ('une', 'top', 'premium', 'annonce', 'essentiel', 'prestige', 'elite', 'campagne'));
alter table public.orders drop constraint orders_listing_needed;
alter table public.orders add constraint orders_listing_needed check ((product in ('essentiel', 'prestige', 'elite', 'campagne')) = (listing_id is null));
alter table public.orders add constraint orders_campaign_needed check ((product = 'campagne') = (campaign_id is not null));

create or replace function public.order_price() returns trigger language plpgsql set search_path = '' as $$
begin
  new.cur := 'XOF';
  new.included := false;
  if new.product = 'campagne' then
    select c.quote_amount into new.amount from public.campaigns c
    where c.id = new.campaign_id and c.owner_id = new.owner_id and c.status = 'devis';
  else
    new.amount := case
      when new.product = 'top' and new.days = 7 then 25000
      when new.product = 'top' and new.days = 30 then 90000
      when new.product = 'une' and new.days = 7 then 100000
      when new.product = 'une' and new.days = 30 then 350000
      when new.product = 'premium' and new.days = 30 then 400000
      when new.product = 'annonce' and new.days = 90 then 75000
      when new.product = 'essentiel' and new.days = 30 then 50000
      when new.product = 'prestige' and new.days = 30 then 150000
      when new.product = 'elite' and new.days = 30 then 350000
      else null end;
  end if;
  if new.amount is null then raise exception 'Offre inconnue'; end if;
  return new;
end $$;

create or replace function public.accept_campaign_quote(campaign uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare c public.campaigns; oid uuid;
begin
  select * into c from public.campaigns where id = campaign;
  if c.id is null or c.owner_id <> public.acting_owner() or not public.can_manage() then raise exception 'DROIT_INSUFFISANT'; end if;
  if c.status <> 'devis' then raise exception 'PAS_DE_DEVIS'; end if;
  select id into oid from public.orders where campaign_id = c.id and status = 'en attente' limit 1;
  if oid is null then
    insert into public.orders (owner_id, product, days, campaign_id, status)
    values (c.owner_id, 'campagne', case when c.start_date is not null and c.end_date is not null then c.end_date - c.start_date + 1 end, c.id, 'en attente')
    returning id into oid;
  end if;
  return oid;
end $$;

create or replace function public.activate_order(order_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  span interval;
begin
  select * into o from public.orders where id = order_id for update;
  if o.id is null or o.status <> 'en attente' then raise exception 'Commande introuvable ou déjà traitée'; end if;
  span := make_interval(days => coalesce(o.days, 0));
  update public.orders set status = 'payée', paid_at = now() where id = o.id;
  if o.product = 'top' then
    update public.listings set top_until = greatest(coalesce(top_until, now()), now()) + span where id = o.listing_id;
  elsif o.product = 'une' then
    update public.listings set featured_until = greatest(coalesce(featured_until, now()), now()) + span where id = o.listing_id;
  elsif o.product = 'premium' then
    update public.listings set premium_until = greatest(coalesce(premium_until, now()), now()) + span where id = o.listing_id;
  elsif o.product = 'annonce' then
    update public.listings set paid_until = greatest(coalesce(paid_until, now()), now()) + span where id = o.listing_id;
    update public.listings set status = 'published' where id = o.listing_id and status in ('pending', 'draft', 'paused');
  elsif o.product = 'campagne' then
    update public.campaigns set status = 'payee', paid_at = now(), updated_at = now() where id = o.campaign_id and status = 'devis';
  else
    update public.profiles set
      plan_until = case when plan = o.product then greatest(coalesce(plan_until, now()), now()) + span else now() + span end,
      plan = o.product
    where id = o.owner_id;
  end if;
end $$;
revoke execute on function public.activate_order(uuid) from public, anon, authenticated;

-- Publicités en cours de diffusion (lecture publique, champs publics seulement)
create or replace function public.active_ads() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object(
    'id', c.id, 'type', c.type, 'placements', c.placements, 'kinds', c.kinds, 'countries', c.countries,
    'link', c.link_url, 'headline', c.headline, 'body', c.body, 'image', c.image_url, 'mobile_image', c.mobile_image_url,
    'video', c.video_url, 'logo', c.logo_url, 'listing_id', c.listing_id,
    'advertiser', coalesce(nullif(p.company, ''), p.full_name)
  )), '[]')
  from public.campaigns c join public.profiles p on p.id = c.owner_id
  where c.status = 'payee' and c.type in ('banniere', 'sponsorise', 'rubrique', 'video')
    and current_date between c.start_date and c.end_date and p.suspended_at is null
$$;

create or replace function public.count_ad(campaign uuid, what text) returns void
language sql security definer set search_path = '' as $$
  update public.campaigns set
    views = views + case when what = 'view' then 1 else 0 end,
    clicks = clicks + case when what = 'click' then 1 else 0 end
  where id = campaign and status = 'payee' and current_date between start_date and end_date
$$;

revoke execute on function public.submit_campaign(uuid), public.reopen_campaign(uuid), public.cancel_campaign(uuid), public.accept_campaign_quote(uuid) from public, anon;
grant execute on function public.submit_campaign(uuid), public.reopen_campaign(uuid), public.cancel_campaign(uuid), public.accept_campaign_quote(uuid) to authenticated;
grant execute on function public.active_ads(), public.count_ad(uuid, text) to anon, authenticated;

-- Administration des campagnes
create or replace function public.admin_campaigns() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return coalesce((select json_agg(r order by r.updated_at desc) from (
    select c.*, u.email as owner_email, coalesce(nullif(p.company, ''), p.full_name) as owner_name, l.title as listing_title
    from public.campaigns c left join public.profiles p on p.id = c.owner_id left join auth.users u on u.id = c.owner_id
      left join public.listings l on l.id = c.listing_id
    where c.status <> 'brouillon') r), '[]');
end $$;

create or replace function public.admin_quote_campaign(campaign uuid, amount numeric, note text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  if amount is null or amount < 0 then raise exception 'Montant invalide'; end if;
  update public.orders set status = 'annulée' where campaign_id = campaign and status = 'en attente';
  update public.campaigns set status = 'devis', quote_amount = amount, quote_note = nullif(trim(note), ''), updated_at = now()
  where id = campaign and status in ('en_etude', 'devis');
end $$;

create or replace function public.admin_set_campaign_status(campaign uuid, new_status text, note text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  if new_status not in ('refusee', 'suspendue', 'payee', 'en_etude') then raise exception 'Statut inconnu'; end if;
  if new_status in ('refusee', 'en_etude') then update public.orders set status = 'annulée' where campaign_id = campaign and status = 'en attente'; end if;
  update public.campaigns set status = new_status, updated_at = now(),
    quote_note = coalesce(nullif(trim(note), ''), quote_note),
    paid_at = case when new_status = 'payee' then coalesce(paid_at, now()) else paid_at end
  where id = campaign;
end $$;

create or replace function public.admin_campaign_dates(campaign uuid, starts date, ends date) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  if starts is null or ends is null or ends < starts then raise exception 'Dates invalides'; end if;
  update public.campaigns set start_date = starts, end_date = ends, updated_at = now() where id = campaign;
end $$;

revoke execute on function public.admin_campaigns(), public.admin_quote_campaign(uuid, numeric, text), public.admin_set_campaign_status(uuid, text, text), public.admin_campaign_dates(uuid, date, date) from public, anon;
grant execute on function public.admin_campaigns(), public.admin_quote_campaign(uuid, numeric, text), public.admin_set_campaign_status(uuid, text, text), public.admin_campaign_dates(uuid, date, date) to authenticated;

-- Tableau de bord : campagnes à étudier ; commandes : nom de la campagne
create or replace function public.admin_campaigns_review() returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.campaigns where status = 'en_etude'
$$;
revoke execute on function public.admin_campaigns_review() from public, anon, authenticated;

create or replace function public.admin_orders() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return coalesce((select json_agg(r order by r.created_at desc) from (
    select o.id, o.product, o.days, o.amount, o.cur, o.status, o.method, o.created_at, o.paid_at, o.listing_id,
      coalesce(l.title, c.name) as listing_title, o.owner_id, u.email as owner_email, coalesce(nullif(p.company, ''), p.full_name) as owner_name
    from public.orders o left join public.listings l on l.id = o.listing_id left join public.campaigns c on c.id = o.campaign_id
      left join public.profiles p on p.id = o.owner_id left join auth.users u on u.id = o.owner_id) r), '[]');
end $$;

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
    'campaigns_review', public.admin_campaigns_review(),
    'payment_test', public.payment_test_mode()
  );
end $$;


-- Annonce sponsorisée liée à une annonce : photo, titre et lieu de l'annonce (si elle est en ligne)
create or replace function public.active_ads() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object(
    'id', c.id, 'type', c.type, 'placements', c.placements, 'kinds', c.kinds, 'countries', c.countries,
    'link', c.link_url, 'headline', c.headline, 'body', c.body, 'image', c.image_url, 'mobile_image', c.mobile_image_url,
    'video', c.video_url, 'logo', c.logo_url,
    'listing_id', case when l.status = 'published' then c.listing_id end,
    'listing_image', case when l.status = 'published' then l.images[1] end,
    'listing_title', case when l.status = 'published' then l.title end,
    'listing_place', case when l.status = 'published' then l.place end,
    'advertiser', coalesce(nullif(p.company, ''), p.full_name)
  )), '[]')
  from public.campaigns c join public.profiles p on p.id = c.owner_id left join public.listings l on l.id = c.listing_id
  where c.status = 'payee' and c.type in ('banniere', 'sponsorise', 'rubrique', 'video')
    and current_date between c.start_date and c.end_date and p.suspended_at is null
$$;
revoke execute on function public.campaign_listing_guard() from public, anon, authenticated;
