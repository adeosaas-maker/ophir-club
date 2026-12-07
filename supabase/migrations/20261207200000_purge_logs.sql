-- Durées de conservation annoncées dans la politique de confidentialité, appliquées chaque jour par /api/alerts
create or replace function public.purge_old_logs(secret text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.alerts_check_secret(secret);
  delete from public.listing_view_log where seen_at < now() - interval '1 day';
  delete from public.phone_reveals where created_at < now() - interval '12 months';
end $$;
revoke all on function public.purge_old_logs(text) from public;
grant execute on function public.purge_old_logs(text) to anon, authenticated;
