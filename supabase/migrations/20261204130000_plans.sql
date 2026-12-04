-- Formules (Particulier à l'annonce ; Essentiel, Prestige, Élite au mois),
-- mises en avant incluses, et activation des commandes une fois payées.

-- 1. Formule du vendeur (modifiable seulement par la base, jamais par le navigateur)
alter table public.profiles
  add column if not exists plan text check (plan in ('essentiel', 'prestige', 'elite')),
  add column if not exists plan_until timestamptz;
revoke update on public.profiles from anon, authenticated;
grant update (full_name, role, phone, company, updated_at) on public.profiles to authenticated;

-- 2. Annonces : publication payée (particuliers) et statut « en attente de paiement »
alter table public.listings add column if not exists paid_until timestamptz;
alter table public.listings drop constraint listings_status_check;
alter table public.listings add constraint listings_status_check check (status in ('draft', 'pending', 'published', 'paused'));

-- 3. Commandes : formules, publication à l'annonce, mises en avant incluses
alter table public.orders alter column listing_id drop not null;
alter table public.orders add column if not exists included boolean not null default false;
alter table public.orders drop constraint orders_amount_check;
alter table public.orders add constraint orders_amount_check check (amount >= 0);
alter table public.orders drop constraint orders_product_check;
alter table public.orders add constraint orders_product_check check (product in ('une', 'top', 'premium', 'annonce', 'essentiel', 'prestige', 'elite'));
alter table public.orders drop constraint orders_days_check;
alter table public.orders add constraint orders_days_check check (days in (7, 30, 90));
alter table public.orders add constraint orders_listing_needed check ((product in ('essentiel', 'prestige', 'elite')) = (listing_id is null));

create or replace function public.order_price() returns trigger language plpgsql set search_path = '' as $$
begin
  new.cur := 'XOF';
  new.included := false;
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
  if new.amount is null then raise exception 'Offre inconnue'; end if;
  return new;
end $$;

drop policy "Le vendeur crée ses commandes" on public.orders;
create policy "Le vendeur crée ses commandes" on public.orders for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'en attente'
    and (listing_id is null or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = (select auth.uid()))));

-- 4. Limites des formules
create function public.plan_limit(p text) returns int language sql immutable set search_path = '' as $$
  select case p when 'essentiel' then 10 when 'prestige' then 30 else null end
$$;
create function public.plan_credits(p text, product text) returns int language sql immutable set search_path = '' as $$
  select case
    when p = 'prestige' and product = 'top' then 2
    when p = 'elite' and product = 'top' then 2
    when p = 'elite' and product = 'une' then 1
    else 0 end
$$;

-- 5. Garde de publication : quota de la formule, ou publication payée pour les particuliers
create function public.listings_publish_guard() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  pr record;
  used int;
begin
  if new.owner_id is null or new.status <> 'published' then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'published' then return new; end if;
  select plan, plan_until into pr from public.profiles where id = new.owner_id;
  if pr.plan is not null and pr.plan_until > now() then
    if public.plan_limit(pr.plan) is not null then
      select count(*) into used from public.listings where owner_id = new.owner_id and status = 'published' and id <> new.id;
      if used >= public.plan_limit(pr.plan) then raise exception 'LIMITE_FORMULE'; end if;
    end if;
    return new;
  end if;
  if new.paid_until is null or new.paid_until <= now() then raise exception 'PAIEMENT_REQUIS'; end if;
  return new;
end $$;
create trigger listings_publish_guard before insert or update of status on public.listings
  for each row execute function public.listings_publish_guard();

-- 6. Visibilité publique : annonce publiée ET (formule active OU publication payée en cours)
create function public.listing_is_live(owner uuid, paid timestamptz) returns boolean
language sql stable security definer set search_path = '' as $$
  select owner is null
    or (paid is not null and paid > now())
    or exists (select 1 from public.profiles p where p.id = owner and p.plan is not null and p.plan_until > now())
$$;
drop policy "Annonces publiées visibles par tous" on public.listings;
create policy "Annonces publiées visibles par tous" on public.listings for select
  using ((status = 'published' and public.listing_is_live(owner_id, paid_until)) or owner_id = (select auth.uid()));

-- 7. Activation d'une commande payée (appelée plus tard par le prestataire de paiement, côté serveur)
create function public.activate_order(order_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  span interval;
begin
  select * into o from public.orders where id = order_id for update;
  if o.id is null or o.status <> 'en attente' then raise exception 'Commande introuvable ou déjà traitée'; end if;
  span := make_interval(days => o.days);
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
  else
    update public.profiles set
      plan_until = case when plan = o.product then greatest(coalesce(plan_until, now()), now()) + span else now() + span end,
      plan = o.product
    where id = o.owner_id;
  end if;
end $$;
revoke execute on function public.activate_order(uuid) from public, anon, authenticated;

-- 8. Mises en avant incluses dans la formule (7 jours chacune, quota par mois de formule)
create function public.use_included_boost(listing text, product text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  pr record;
  used int;
  new_id uuid;
begin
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
revoke execute on function public.use_included_boost(text, text) from public, anon;
grant execute on function public.use_included_boost(text, text) to authenticated;

-- 9. Ce qu'il reste de la formule ce mois-ci (pour l'espace pro)
create function public.my_plan() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'plan', case when p.plan_until > now() then p.plan end,
    'until', case when p.plan_until > now() then p.plan_until end,
    'limit', case when p.plan_until > now() then public.plan_limit(p.plan) end,
    'live', (select count(*) from public.listings l where l.owner_id = p.id and l.status = 'published'),
    'top_left', case when p.plan_until > now() then public.plan_credits(p.plan, 'top') - (select count(*) from public.orders o where o.owner_id = p.id and o.included and o.product = 'top' and o.created_at >= p.plan_until - interval '30 days') else 0 end,
    'une_left', case when p.plan_until > now() then public.plan_credits(p.plan, 'une') - (select count(*) from public.orders o where o.owner_id = p.id and o.included and o.product = 'une' and o.created_at >= p.plan_until - interval '30 days') else 0 end
  ) from public.profiles p where p.id = auth.uid()
$$;
revoke execute on function public.my_plan() from public, anon;
grant execute on function public.my_plan() to authenticated;
