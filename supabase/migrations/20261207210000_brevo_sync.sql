-- Synchronisation des abonnés à la newsletter vers une liste Brevo (faite chaque jour par /api/alerts)
alter table public.newsletter_subscribers add column if not exists brevo_synced_at timestamptz;

create or replace function public.newsletter_to_sync(secret text) returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.alerts_check_secret(secret);
  return coalesce((select json_agg(json_build_object('id', s.id, 'email', s.email) order by s.id)
    from (select id, email from public.newsletter_subscribers where brevo_synced_at is null order by id limit 500) s), '[]');
end $$;

create or replace function public.newsletter_mark_synced(secret text, ids bigint[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.alerts_check_secret(secret);
  update public.newsletter_subscribers set brevo_synced_at = now() where id = any(ids);
end $$;

revoke all on function public.newsletter_to_sync(text) from public;
revoke all on function public.newsletter_mark_synced(text, bigint[]) from public;
grant execute on function public.newsletter_to_sync(text) to anon, authenticated;
grant execute on function public.newsletter_mark_synced(text, bigint[]) to anon, authenticated;
