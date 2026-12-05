-- Équipes des agences et concessionnaires : membres invités par e-mail, rôles Administrateur / Éditeur.
-- Le titulaire du compte n'est pas dans la table : il garde tous les droits.

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  email text not null check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role text not null default 'editeur' check (role in ('admin', 'editeur')),
  user_id uuid unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  joined_at timestamptz,
  unique (owner_id, email)
);
create index team_members_email_idx on public.team_members (email);
alter table public.team_members enable row level security;

-- Compte au nom duquel l'utilisateur agit (le titulaire s'il est membre d'une équipe)
create or replace function public.acting_owner() returns uuid
language sql stable security definer set search_path = '' as $$
  select coalesce((select t.owner_id from public.team_members t where t.user_id = auth.uid()), auth.uid())
$$;

-- 'titulaire', 'admin' ou 'editeur'
create or replace function public.team_role() returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select t.role from public.team_members t where t.user_id = auth.uid()), 'titulaire')
$$;

create or replace function public.can_manage() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.team_role() in ('titulaire', 'admin')
$$;

create or replace function public.can_sell() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = public.acting_owner() and p.role <> 'Acheteur')
$$;

-- Nombre de membres possibles (hors titulaire) : sans formule ou Essentiel 1, Prestige 3, Élite illimité
create or replace function public.team_limit(p text) returns int
language sql immutable set search_path = '' as $$
  select case p when 'prestige' then 3 when 'elite' then null else 1 end
$$;

-- Garde-fous des invitations
create or replace function public.team_members_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  pr record;
  used int;
  lim int;
begin
  select role, plan, plan_until into pr from public.profiles where id = new.owner_id;
  if pr.role not in ('Agence immobilière', 'Concessionnaire automobile') then raise exception 'EQUIPE_RESERVEE'; end if;
  if exists (select 1 from auth.users u where u.id = new.owner_id and lower(u.email) = new.email) then raise exception 'DEJA_TITULAIRE'; end if;
  lim := public.team_limit(case when pr.plan_until > now() then pr.plan end);
  if lim is not null then
    select count(*) into used from public.team_members where owner_id = new.owner_id;
    if used >= lim then raise exception 'LIMITE_EQUIPE'; end if;
  end if;
  return new;
end $$;
create trigger team_members_guard before insert on public.team_members
  for each row execute function public.team_members_guard();

-- Le titulaire et les administrateurs gèrent l'équipe ; chacun voit sa propre invitation
create policy "L'équipe est visible par ceux qui la gèrent" on public.team_members for select
  using ((owner_id = (select public.acting_owner()) and (select public.can_manage()))
         or user_id = (select auth.uid())
         or (user_id is null and email = lower((select auth.email()))));
create policy "Inviter un membre" on public.team_members for insert
  with check (owner_id = (select public.acting_owner()) and (select public.can_manage()) and user_id is null and joined_at is null);
create policy "Changer le rôle d'un membre" on public.team_members for update
  using (owner_id = (select public.acting_owner()) and (select public.can_manage()) and user_id is distinct from (select auth.uid()))
  with check (owner_id = (select public.acting_owner()));
create policy "Retirer un membre ou quitter l'équipe" on public.team_members for delete
  using ((owner_id = (select public.acting_owner()) and (select public.can_manage()))
         or user_id = (select auth.uid())
         or (user_id is null and email = lower((select auth.email()))));
revoke all on public.team_members from anon, authenticated;
grant select, delete on public.team_members to authenticated;
grant insert (owner_id, email, role) on public.team_members to authenticated;
grant update (role) on public.team_members to authenticated;

-- Liste de l'équipe avec les noms des membres
create or replace function public.team_list() returns table (id uuid, email text, role text, full_name text, joined_at timestamptz, created_at timestamptz, is_me boolean)
language sql stable security definer set search_path = '' as $$
  select t.id, t.email, t.role, p.full_name, t.joined_at, t.created_at, t.user_id = auth.uid()
  from public.team_members t left join public.profiles p on p.id = t.user_id
  where t.owner_id = public.acting_owner() and public.can_manage()
  order by t.created_at
$$;

-- Invitation en attente pour l'utilisateur connecté
create or replace function public.my_invitation() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('id', t.id, 'role', t.role, 'company', coalesce(p.company, p.full_name))
  from public.team_members t join public.profiles p on p.id = t.owner_id
  where t.user_id is null and t.email = lower(auth.email())
  order by t.created_at desc limit 1
$$;

-- Accepter une invitation (e-mail confirmé requis)
create or replace function public.accept_invitation(invitation uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  t public.team_members;
begin
  if uid is null then raise exception 'NON_CONNECTE'; end if;
  if not exists (select 1 from auth.users u where u.id = uid and u.email_confirmed_at is not null) then raise exception 'EMAIL_NON_CONFIRME'; end if;
  select * into t from public.team_members where id = invitation and user_id is null and email = lower(auth.email()) for update;
  if t.id is null then raise exception 'INVITATION_INTROUVABLE'; end if;
  if exists (select 1 from public.team_members where user_id = uid) then raise exception 'DEJA_MEMBRE'; end if;
  if exists (select 1 from public.listings where owner_id = uid) or exists (select 1 from public.team_members where owner_id = uid) then
    raise exception 'COMPTE_VENDEUR';
  end if;
  update public.team_members set user_id = uid, joined_at = now() where id = t.id;
end $$;

-- Résumé du compte pour l'en-tête et l'espace pro
create or replace function public.my_account() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'owner', public.acting_owner(),
    'team_role', public.team_role(),
    'seller', public.can_sell(),
    'company', (select coalesce(p.company, p.full_name) from public.profiles p where p.id = public.acting_owner()),
    'owner_role', (select p.role from public.profiles p where p.id = public.acting_owner())
  )
$$;

revoke execute on function public.team_list(), public.my_invitation(), public.accept_invitation(uuid), public.my_account() from public, anon;
grant execute on function public.team_list(), public.my_invitation(), public.accept_invitation(uuid), public.my_account() to authenticated;

-- Annonces : les membres agissent au nom du titulaire
drop policy "Annonces publiées visibles par tous" on public.listings;
create policy "Annonces publiées visibles par tous" on public.listings for select
  using (((status = 'published') and public.listing_is_live(owner_id, paid_until)) or owner_id = (select public.acting_owner()));
drop policy "Le vendeur crée ses annonces" on public.listings;
create policy "Le vendeur crée ses annonces" on public.listings for insert
  with check (owner_id = (select public.acting_owner()) and (select public.can_sell()));
drop policy "Le vendeur modifie ses annonces" on public.listings;
create policy "Le vendeur modifie ses annonces" on public.listings for update
  using (owner_id = (select public.acting_owner())) with check (owner_id = (select public.acting_owner()));
drop policy "Le vendeur supprime ses annonces" on public.listings;
create policy "Le vendeur supprime ses annonces" on public.listings for delete
  using (owner_id = (select public.acting_owner()));

drop policy "Le vendeur lit ses demandes" on public.listing_messages;
create policy "Le vendeur lit ses demandes" on public.listing_messages for select
  using (exists (select 1 from public.listings l where l.id = listing_messages.listing_id and l.owner_id = (select public.acting_owner())));

-- Commandes et paiements : titulaire et administrateurs seulement
drop policy "Le vendeur voit ses commandes" on public.orders;
create policy "Le vendeur voit ses commandes" on public.orders for select
  using (owner_id = (select public.acting_owner()) and (select public.can_manage()));
drop policy "Le vendeur crée ses commandes" on public.orders;
create policy "Le vendeur crée ses commandes" on public.orders for insert
  with check (owner_id = (select public.acting_owner()) and status = 'en attente' and (select public.can_sell()) and (select public.can_manage())
    and (listing_id is null or exists (select 1 from public.listings l where l.id = orders.listing_id and l.owner_id = (select public.acting_owner()))));
drop policy "Le vendeur choisit le moyen de paiement" on public.orders;
create policy "Le vendeur choisit le moyen de paiement" on public.orders for update
  using (owner_id = (select public.acting_owner()) and (select public.can_manage()) and status = 'en attente')
  with check (owner_id = (select public.acting_owner()));

-- Profil de l'entreprise : lisible par l'équipe, modifiable par le titulaire et les administrateurs
create policy "L'équipe lit le profil de l'entreprise" on public.profiles for select
  using (id = (select public.acting_owner()));
create policy "Les administrateurs modifient le profil de l'entreprise" on public.profiles for update
  using (id = (select public.acting_owner()) and (select public.team_role()) = 'admin')
  with check (id = (select public.acting_owner()));

-- Photos : rangées dans le dossier du titulaire
drop policy "Le vendeur ajoute ses photos" on storage.objects;
create policy "Le vendeur ajoute ses photos" on storage.objects for insert
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = ((select public.acting_owner()))::text);
drop policy "Le vendeur supprime ses photos" on storage.objects;
create policy "Le vendeur supprime ses photos" on storage.objects for delete
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = ((select public.acting_owner()))::text);

-- Formule et mises en avant incluses : au nom du titulaire
create or replace function public.my_plan() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'plan', case when p.plan_until > now() then p.plan end,
    'until', case when p.plan_until > now() then p.plan_until end,
    'limit', case when p.plan_until > now() then public.plan_limit(p.plan) end,
    'live', (select count(*) from public.listings l where l.owner_id = p.id and l.status = 'published'),
    'top_left', case when p.plan_until > now() then public.plan_credits(p.plan, 'top') - (select count(*) from public.orders o where o.owner_id = p.id and o.included and o.product = 'top' and o.created_at >= p.plan_until - interval '30 days') else 0 end,
    'une_left', case when p.plan_until > now() then public.plan_credits(p.plan, 'une') - (select count(*) from public.orders o where o.owner_id = p.id and o.included and o.product = 'une' and o.created_at >= p.plan_until - interval '30 days') else 0 end,
    'team_limit', public.team_limit(case when p.plan_until > now() then p.plan end),
    'team_used', (select count(*) from public.team_members t where t.owner_id = p.id)
  ) from public.profiles p where p.id = public.acting_owner()
$$;

create or replace function public.use_included_boost(listing text, product text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.acting_owner();
  pr record;
  used int;
  new_id uuid;
begin
  if not public.can_manage() then raise exception 'DROIT_INSUFFISANT'; end if;
  if product not in ('top', 'une') then raise exception 'Offre inconnue'; end if;
  if not exists (select 1 from public.listings l where l.id = listing and l.owner_id = uid and l.status = 'published') then
    raise exception 'Annonce introuvable';
  end if;
  select plan, plan_until into pr from public.profiles where id = uid;
  if pr.plan is null or pr.plan_until <= now() then raise exception 'AUCUNE_FORMULE'; end if;
  select count(*) into used from public.orders o
    where o.owner_id = uid and o.included and o.product = use_included_boost.product and o.created_at >= pr.plan_until - interval '30 days';
  if used >= public.plan_credits(pr.plan, product) then raise exception 'PLUS_DE_CREDIT'; end if;
  insert into public.orders (owner_id, listing_id, product, days, amount, status, paid_at)
    values (uid, listing, product, 7, 1, 'payée', now()) returning id into new_id;
  update public.orders set amount = 0, included = true where id = new_id;
  if product = 'top' then
    update public.listings set top_until = greatest(coalesce(top_until, now()), now()) + interval '7 days' where id = listing;
  else
    update public.listings set featured_until = greatest(coalesce(featured_until, now()), now()) + interval '7 days' where id = listing;
  end if;
end $$;

-- Un administrateur ne change pas le type de compte de l'entreprise
create or replace function public.profiles_role_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and auth.uid() <> new.id then raise exception 'DROIT_INSUFFISANT'; end if;
  return new;
end $$;
create trigger profiles_role_guard before update on public.profiles
  for each row execute function public.profiles_role_guard();

-- Une commande passée par un administrateur est au nom du titulaire
alter table public.orders alter column owner_id set default public.acting_owner();
