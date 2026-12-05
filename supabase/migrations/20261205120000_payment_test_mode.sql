-- Mode test des paiements : tant qu'aucun prestataire n'est branché, une carte de test valide la commande.
-- Activer :   update public.app_settings set value = 'true' where key = 'paiement_test';
-- Désactiver (obligatoire avant l'ouverture au public) : ... set value = 'false' ...

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null
);
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
insert into public.app_settings (key, value) values ('paiement_test', 'true') on conflict (key) do nothing;

create or replace function public.payment_test_mode() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select value = 'true'::jsonb from public.app_settings where key = 'paiement_test'), false)
$$;

-- Paiement simulé par carte de test : seulement en mode test, par le titulaire ou un administrateur
create or replace function public.simulate_card_payment(order_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
begin
  if not public.payment_test_mode() then raise exception 'MODE_TEST_INACTIF'; end if;
  if not public.can_manage() then raise exception 'DROIT_INSUFFISANT'; end if;
  select * into o from public.orders where id = order_id;
  if o.id is null or o.owner_id <> public.acting_owner() or o.status <> 'en attente' then raise exception 'Commande introuvable ou déjà traitée'; end if;
  update public.orders set method = 'carte' where id = o.id;
  perform public.activate_order(o.id);
end $$;

revoke execute on function public.simulate_card_payment(uuid) from public, anon;
grant execute on function public.simulate_card_payment(uuid) to authenticated;
grant execute on function public.payment_test_mode() to anon, authenticated;
