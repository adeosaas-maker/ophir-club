-- Protection contre les robots : limites d'envoi par adresse IP (empreinte, jamais l'IP en clair), par e-mail et au total.
-- S'applique dans la base : un robot qui contourne le site et écrit directement dans l'API est bloqué de la même façon.

-- Empreinte de l'adresse IP de la requête (cf-connecting-ip, sinon le premier x-forwarded-for)
create or replace function public.client_fingerprint() returns text
language sql stable set search_path = '' as $$
  select nullif(md5('ophir:' || coalesce(
    current_setting('request.headers', true)::json ->> 'cf-connecting-ip',
    split_part(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ',', 1),
    '')), md5('ophir:'))
$$;
revoke execute on function public.client_fingerprint() from public, anon, authenticated;

alter table public.contact_messages add column if not exists ip_hash text;
alter table public.newsletter_subscribers add column if not exists ip_hash text;
alter table public.listing_messages add column if not exists ip_hash text;
create index if not exists contact_messages_ip on public.contact_messages (ip_hash, created_at);
create index if not exists newsletter_ip on public.newsletter_subscribers (ip_hash, created_at);
create index if not exists listing_messages_ip on public.listing_messages (ip_hash, created_at);
create index if not exists newsletter_email on public.newsletter_subscribers (lower(email));

-- Formulaire de contact : 5 messages par heure et par connexion, 300 par heure au total
create or replace function public.contact_messages_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.ip_hash := public.client_fingerprint();
  new.status := 'nouveau';
  new.created_at := now();
  if new.ip_hash is not null and (select count(*) from public.contact_messages where ip_hash = new.ip_hash and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'TROP_DE_MESSAGES';
  end if;
  if (select count(*) from public.contact_messages where created_at > now() - interval '1 hour') >= 300 then
    raise exception 'TROP_DE_MESSAGES';
  end if;
  return new;
end $$;
drop trigger if exists contact_messages_guard on public.contact_messages;
create trigger contact_messages_guard before insert on public.contact_messages for each row execute function public.contact_messages_guard();

-- Newsletter : une adresse n'est inscrite qu'une fois (doublon ignoré sans erreur), 5 inscriptions par heure et par connexion
create or replace function public.newsletter_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.email := lower(trim(new.email));
  new.ip_hash := public.client_fingerprint();
  new.created_at := now();
  if exists (select 1 from public.newsletter_subscribers where lower(email) = new.email) then return null; end if;
  if new.ip_hash is not null and (select count(*) from public.newsletter_subscribers where ip_hash = new.ip_hash and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'TROP_DE_MESSAGES';
  end if;
  if (select count(*) from public.newsletter_subscribers where created_at > now() - interval '1 hour') >= 500 then
    raise exception 'TROP_DE_MESSAGES';
  end if;
  return new;
end $$;
drop trigger if exists newsletter_guard on public.newsletter_subscribers;
create trigger newsletter_guard before insert on public.newsletter_subscribers for each row execute function public.newsletter_guard();

-- Messages aux vendeurs : 10 par heure et par connexion, 3 par jour pour une même annonce et une même adresse,
-- et l'expéditeur est toujours le compte réellement connecté (impossible d'écrire au nom d'un autre)
create or replace function public.listing_messages_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.sender_id := auth.uid();
  new.ip_hash := public.client_fingerprint();
  new.created_at := now();
  if new.ip_hash is not null and (select count(*) from public.listing_messages where ip_hash = new.ip_hash and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'TROP_DE_MESSAGES';
  end if;
  if (select count(*) from public.listing_messages where listing_id = new.listing_id and lower(email) = lower(new.email) and created_at > now() - interval '1 day') >= 3 then
    raise exception 'TROP_DE_MESSAGES';
  end if;
  if (select count(*) from public.listing_messages where created_at > now() - interval '1 hour') >= 500 then
    raise exception 'TROP_DE_MESSAGES';
  end if;
  return new;
end $$;
drop trigger if exists listing_messages_guard on public.listing_messages;
create trigger listing_messages_guard before insert on public.listing_messages for each row execute function public.listing_messages_guard();

-- Compteur de vues : une vue par connexion et par annonce toutes les 30 minutes
create table if not exists public.listing_view_log (listing_id text not null, ip_hash text not null, seen_at timestamptz not null default now(), primary key (listing_id, ip_hash));
alter table public.listing_view_log enable row level security;
revoke all on public.listing_view_log from anon, authenticated;
create or replace function public.count_listing_view(listing text) returns void
language plpgsql security definer set search_path = '' as $$
declare fp text := coalesce(public.client_fingerprint(), 'inconnu');
begin
  if exists (select 1 from public.listing_view_log where listing_id = listing and ip_hash = fp and seen_at > now() - interval '30 minutes') then return; end if;
  insert into public.listing_view_log (listing_id, ip_hash, seen_at) values (listing, fp, now())
  on conflict (listing_id, ip_hash) do update set seen_at = excluded.seen_at;
  update public.listings set views = views + 1 where id = listing and status = 'published';
end $$;

revoke execute on function public.contact_messages_guard(), public.newsletter_guard(), public.listing_messages_guard() from public, anon, authenticated;
