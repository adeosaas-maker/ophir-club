-- Newsletter : désinscriptions synchronisées dans les deux sens avec Brevo (passage quotidien de /api/alerts)
alter table public.newsletter_subscribers add column if not exists removed_at timestamptz;

-- Retrait depuis l'administration : immédiat si l'adresse n'est pas encore dans Brevo, sinon après son retrait de la liste Brevo
create or replace function public.admin_delete_subscriber(subscriber bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  delete from public.newsletter_subscribers where id = subscriber and brevo_synced_at is null;
  update public.newsletter_subscribers set removed_at = now() where id = subscriber;
end $$;

create or replace function public.admin_newsletter() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return coalesce((select json_agg(s order by s.created_at desc) from public.newsletter_subscribers s where s.removed_at is null), '[]');
end $$;

-- Une personne retirée qui se réinscrit elle-même redevient abonnée
create or replace function public.newsletter_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.email := lower(trim(new.email));
  new.ip_hash := public.client_fingerprint();
  new.created_at := now();
  if exists (select 1 from public.newsletter_subscribers where lower(email) = new.email) then
    update public.newsletter_subscribers set removed_at = null, brevo_synced_at = null, created_at = now()
      where lower(email) = new.email and removed_at is not null;
    return null;
  end if;
  if new.ip_hash is not null and (select count(*) from public.newsletter_subscribers where ip_hash = new.ip_hash and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'TROP_DE_MESSAGES';
  end if;
  if (select count(*) from public.newsletter_subscribers where created_at > now() - interval '1 hour') >= 500 then
    raise exception 'TROP_DE_MESSAGES';
  end if;
  return new;
end $$;

create or replace function public.newsletter_to_sync(secret text) returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.alerts_check_secret(secret);
  return coalesce((select json_agg(json_build_object('id', s.id, 'email', s.email) order by s.id)
    from (select id, email from public.newsletter_subscribers where brevo_synced_at is null and removed_at is null order by id limit 500) s), '[]');
end $$;

create or replace function public.newsletter_to_remove(secret text) returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.alerts_check_secret(secret);
  return coalesce((select json_agg(json_build_object('id', s.id, 'email', s.email))
    from (select id, email from public.newsletter_subscribers where removed_at is not null limit 150) s), '[]');
end $$;

create or replace function public.newsletter_purge(secret text, ids bigint[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.alerts_check_secret(secret);
  delete from public.newsletter_subscribers where id = any(ids) and removed_at is not null;
end $$;

-- Désinscrits côté Brevo (lien de désinscription, ou retirés de la liste) : supprimés du site
create or replace function public.newsletter_unsubscribed(secret text, emails text[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  perform public.alerts_check_secret(secret);
  delete from public.newsletter_subscribers where brevo_synced_at is not null and lower(email) = any(select lower(e) from unnest(emails) e);
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.newsletter_to_remove(text) from public;
revoke all on function public.newsletter_purge(text, bigint[]) from public;
revoke all on function public.newsletter_unsubscribed(text, text[]) from public;
grant execute on function public.newsletter_to_remove(text) to anon, authenticated;
grant execute on function public.newsletter_purge(text, bigint[]) to anon, authenticated;
grant execute on function public.newsletter_unsubscribed(text, text[]) to anon, authenticated;
