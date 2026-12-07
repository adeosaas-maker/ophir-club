-- Nouvelle grille tarifaire (7 décembre 2026)
--  Essentiel 112 000 / Prestige 193 000 / Élite 375 000 FCFA par mois ; particulier 130 000 FCFA pour 3 mois
--  Une seule option publicitaire : « Publicité ciblée » (produit 'top'), 25 000 FCFA par semaine (1, 2 ou 4 semaines)
--  Plus de mises en avant offertes chaque mois (les statistiques Prestige / Élite restent)
--  Comptes utilisateurs, titulaire compris : Essentiel 1, Prestige 3, Élite 10
--  Page de l'agence dans l'annuaire : Prestige et Élite seulement

create or replace function public.order_price() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.cur := 'XOF';
  new.included := false;
  new.amount := case
    when new.product = 'top' and new.days in (7, 14, 28) then 25000 * (new.days / 7)
    when new.product = 'annonce' and new.days = 90 then 130000
    when new.product = 'essentiel' and new.days = 30 then 112000
    when new.product = 'prestige' and new.days = 30 then 193000
    when new.product = 'elite' and new.days = 30 then 375000
    else null end;
  if new.amount is null then raise exception 'Offre inconnue'; end if;
  return new;
end $$;

create or replace function public.plan_credits(p text, product text) returns integer
language sql immutable set search_path = '' as $$ select 0 $$;

-- Membres invités en plus du titulaire
create or replace function public.team_limit(p text) returns integer
language sql immutable set search_path = '' as $$
  select case p when 'prestige' then 2 when 'elite' then 9 else 0 end
$$;

-- Une agence apparaît dans l'annuaire (et a sa page) si son titulaire a une formule Prestige ou Élite en cours
create or replace function public.agency_visible(owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = owner and p.plan in ('prestige', 'elite') and p.plan_until > now() and p.suspended_at is null)
$$;
grant execute on function public.agency_visible(uuid) to anon, authenticated;

drop policy if exists "Fiches publiées visibles par tous" on public.agencies;
create policy "Agences Prestige et Élite visibles par tous" on public.agencies for select to anon, authenticated
  using (public.agency_visible(owner_id));

-- Les fonctions qui lisaient « published » suivent la même règle
do $$
declare f text; d text;
begin
  foreach f in array array['public.listing_seller', 'public.agency_ranks', 'public.reveal_agency_phone'] loop
    select pg_get_functiondef(f::regproc) into d;
    d := replace(d, 'a.published', 'public.agency_visible(a.owner_id)');
    execute d;
  end loop;
end $$;

-- Factures : nom de l'option publicitaire
do $$
declare d text;
begin
  select pg_get_functiondef('public.create_invoice'::regproc) into d;
  d := replace(d, 'when ''top'' then ''Mise en avant « En tête des résultats »''', 'when ''top'' then ''Publicité ciblée''');
  execute d;
end $$;
