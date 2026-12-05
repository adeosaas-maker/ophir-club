-- Espace administrateur : accès réservé aux adresses listées dans admin_emails (adresse confirmée).
-- Toutes les actions passent par des fonctions qui vérifient is_admin() ; aucune table n'est ouverte en plus.

create table if not exists public.admin_emails (email text primary key check (email = lower(email)));
alter table public.admin_emails enable row level security;
revoke all on public.admin_emails from anon, authenticated;
insert into public.admin_emails (email) values ('adeosaas@gmail.com'), ('contact@ophirclub.com') on conflict do nothing;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join public.admin_emails a on a.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null)
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Suspension d'un compte : connexion bloquée et annonces masquées
alter table public.profiles add column if not exists suspended_at timestamptz;

create or replace function public.listing_is_live(owner uuid, paid timestamptz) returns boolean
language sql stable security definer set search_path = '' as $$
  select owner is null
    or (not exists (select 1 from public.profiles s where s.id = owner and s.suspended_at is not null)
      and ((paid is not null and paid > now())
        or exists (select 1 from public.profiles p where p.id = owner and p.plan is not null and p.plan_until > now())))
$$;

create or replace function public.admin_guard() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'ACCES_ADMIN_REFUSE'; end if;
end $$;

-- Le garde-fou du type de compte laisse aussi passer l'administrateur
create or replace function public.profiles_role_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and auth.uid() <> new.id and not public.is_admin() then raise exception 'DROIT_INSUFFISANT'; end if;
  return new;
end $$;

-- Tableau de bord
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
    'payment_test', public.payment_test_mode()
  );
end $$;

-- Annonces
create or replace function public.admin_listings() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return coalesce((select json_agg(r order by r.created_at desc) from (
    select l.id, l.kind, l.title, l.place, l.country, l.amount, l.cur, l.status, l.views, l.created_at, l.images[1] as image,
      l.featured_until, l.top_until, l.premium_until, l.paid_until,
      public.listing_is_live(l.owner_id, l.paid_until) as live,
      l.owner_id, u.email as owner_email, coalesce(nullif(p.company, ''), p.full_name) as owner_name, p.role as owner_role
    from public.listings l left join public.profiles p on p.id = l.owner_id left join auth.users u on u.id = l.owner_id) r), '[]');
end $$;

create or replace function public.admin_set_listing_status(listing text, new_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  if new_status not in ('published', 'paused') then raise exception 'Statut inconnu'; end if;
  update public.listings set status = new_status, updated_at = now() where id = listing;
end $$;

create or replace function public.admin_delete_listing(listing text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  delete from public.listings where id = listing;
end $$;

-- Mise en avant offerte (sans commande)
create or replace function public.admin_boost_listing(listing text, product text, days int) returns void
language plpgsql security definer set search_path = '' as $$
declare span interval := make_interval(days => days);
begin
  perform public.admin_guard();
  if days not in (7, 30, 90) then raise exception 'Durée inconnue'; end if;
  if product = 'top' then update public.listings set top_until = greatest(coalesce(top_until, now()), now()) + span where id = listing;
  elsif product = 'une' then update public.listings set featured_until = greatest(coalesce(featured_until, now()), now()) + span where id = listing;
  elsif product = 'premium' then update public.listings set premium_until = greatest(coalesce(premium_until, now()), now()) + span where id = listing;
  elsif product = 'stop' then update public.listings set top_until = null, featured_until = null, premium_until = null where id = listing;
  else raise exception 'Offre inconnue'; end if;
end $$;

-- Membres
create or replace function public.admin_members() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return coalesce((select json_agg(r order by r.created_at desc) from (
    select p.id, u.email, p.full_name, p.role, p.company, p.phone, p.country, p.city, p.plan, p.plan_until, p.created_at,
      p.suspended_at, u.last_sign_in_at, u.email_confirmed_at is not null as confirmed, p.avatar_url, p.logo_url,
      (select count(*) from public.listings l where l.owner_id = p.id) as listings,
      (select count(*) from public.listings l where l.owner_id = p.id and l.status = 'published') as published,
      (select count(*) from public.team_members t where t.owner_id = p.id) as team,
      (select o.email from public.team_members t join auth.users o on o.id = t.owner_id where t.user_id = p.id) as member_of,
      exists (select 1 from public.admin_emails a where a.email = lower(u.email)) as admin
    from public.profiles p join auth.users u on u.id = p.id) r), '[]');
end $$;

create or replace function public.admin_set_role(member uuid, new_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  if new_role not in ('Acheteur', 'Agence immobilière', 'Concessionnaire automobile', 'Vendeur particulier') then raise exception 'Type de compte inconnu'; end if;
  update public.profiles set role = new_role, updated_at = now() where id = member;
end $$;

create or replace function public.admin_set_plan(member uuid, new_plan text, days int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  if new_plan is null then
    update public.profiles set plan = null, plan_until = null where id = member;
    return;
  end if;
  if new_plan not in ('essentiel', 'prestige', 'elite') or days not in (7, 30, 90, 365) then raise exception 'Formule inconnue'; end if;
  update public.profiles set
    plan_until = case when plan = new_plan then greatest(coalesce(plan_until, now()), now()) else now() end + make_interval(days => days),
    plan = new_plan
  where id = member;
end $$;

create or replace function public.admin_suspend(member uuid, suspend boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  if member = auth.uid() then raise exception 'Vous ne pouvez pas suspendre votre propre compte'; end if;
  update public.profiles set suspended_at = case when suspend then now() end where id = member;
  update auth.users set banned_until = case when suspend then 'infinity'::timestamptz end where id = member;
  if suspend then delete from auth.sessions where user_id = member; end if;
end $$;

-- Commandes et abonnements
create or replace function public.admin_orders() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return coalesce((select json_agg(r order by r.created_at desc) from (
    select o.id, o.product, o.days, o.amount, o.cur, o.status, o.method, o.created_at, o.paid_at, o.listing_id,
      l.title as listing_title, o.owner_id, u.email as owner_email, coalesce(nullif(p.company, ''), p.full_name) as owner_name
    from public.orders o left join public.listings l on l.id = o.listing_id
      left join public.profiles p on p.id = o.owner_id left join auth.users u on u.id = o.owner_id) r), '[]');
end $$;

create or replace function public.admin_mark_paid(order_id uuid, pay_method text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  if pay_method not in ('carte', 'mobile-money', 'virement') then raise exception 'Moyen de paiement inconnu'; end if;
  update public.orders set method = pay_method where id = order_id and status = 'en attente';
  perform public.activate_order(order_id);
end $$;

create or replace function public.admin_cancel_order(order_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  update public.orders set status = 'annulée' where id = order_id and status = 'en attente';
end $$;

-- Messages
create or replace function public.admin_messages() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return json_build_object(
    'contact', coalesce((select json_agg(m order by m.created_at desc) from public.contact_messages m), '[]'),
    'requests', coalesce((select json_agg(r order by r.created_at desc) from (
      select m.id, m.listing_id, l.title as listing_title, m.full_name, m.email, m.phone, m.message, m.created_at,
        u.email as seller_email
      from public.listing_messages m left join public.listings l on l.id = m.listing_id left join auth.users u on u.id = l.owner_id) r), '[]'));
end $$;

create or replace function public.admin_set_message_status(message_id bigint, new_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  update public.contact_messages set status = new_status where id = message_id;
end $$;

create or replace function public.admin_delete_message(message_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  delete from public.contact_messages where id = message_id;
end $$;

-- Newsletter
create or replace function public.admin_newsletter() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return coalesce((select json_agg(s order by s.created_at desc) from public.newsletter_subscribers s), '[]');
end $$;

create or replace function public.admin_delete_subscriber(subscriber bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  delete from public.newsletter_subscribers where id = subscriber;
end $$;

-- Réglages
create or replace function public.admin_settings() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return json_build_object(
    'payment_test', public.payment_test_mode(),
    'admins', coalesce((select json_agg(email order by email) from public.admin_emails), '[]'));
end $$;

create or replace function public.admin_set_payment_test(enabled boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  insert into public.app_settings (key, value) values ('paiement_test', to_jsonb(enabled))
  on conflict (key) do update set value = excluded.value;
end $$;

create or replace function public.admin_add_admin(new_email text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  if new_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Adresse e-mail invalide'; end if;
  insert into public.admin_emails (email) values (lower(trim(new_email))) on conflict do nothing;
end $$;

create or replace function public.admin_remove_admin(old_email text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  if lower(old_email) = lower(auth.email()) then raise exception 'Vous ne pouvez pas retirer votre propre accès'; end if;
  delete from public.admin_emails where email = lower(old_email);
end $$;

do $$
declare f text;
begin
  foreach f in array array['admin_guard()', 'admin_stats()', 'admin_listings()', 'admin_set_listing_status(text,text)', 'admin_delete_listing(text)',
    'admin_boost_listing(text,text,int)', 'admin_members()', 'admin_set_role(uuid,text)', 'admin_set_plan(uuid,text,int)', 'admin_suspend(uuid,boolean)',
    'admin_orders()', 'admin_mark_paid(uuid,text)', 'admin_cancel_order(uuid)', 'admin_messages()', 'admin_set_message_status(bigint,text)',
    'admin_delete_message(bigint)', 'admin_newsletter()', 'admin_delete_subscriber(bigint)', 'admin_settings()', 'admin_set_payment_test(boolean)',
    'admin_add_admin(text)', 'admin_remove_admin(text)']
  loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- « Mon compte » indique aussi l'accès administrateur (lien « Administration » dans l'en-tête)
create or replace function public.my_account() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'owner', public.acting_owner(),
    'team_role', public.team_role(),
    'seller', public.can_sell(),
    'company', (select coalesce(p.company, p.full_name) from public.profiles p where p.id = public.acting_owner()),
    'owner_role', (select p.role from public.profiles p where p.id = public.acting_owner()),
    'avatar', (select p.avatar_url from public.profiles p where p.id = auth.uid()),
    'admin', public.is_admin()
  )
$$;
