-- Vendeur d'une annonce publiée, pour la page de l'annonce : seulement ce qu'un acheteur doit voir.
-- Particulier : prénom et initiale. Agence ou concessionnaire : nom de l'entreprise.
create or replace function public.listing_seller(listing text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'name', case when p.role in ('Agence immobilière', 'Concessionnaire automobile') and coalesce(p.company, '') <> '' then p.company
                 else nullif(trim(split_part(coalesce(p.full_name, ''), ' ', 1) || ' ' || coalesce(left(nullif(split_part(coalesce(p.full_name, ''), ' ', 2), ''), 1) || '.', '')), '') end,
    'role', p.role,
    'city', p.city,
    'country', p.country,
    'phone', p.phone,
    'since', p.created_at,
    'listings', (select count(*) from public.listings x where x.owner_id = l.owner_id and x.status = 'published' and public.listing_is_live(x.owner_id, x.paid_until)),
    'agency', (select a.id from public.agencies a where a.owner_id = l.owner_id and a.published)
  )
  from public.listings l join public.profiles p on p.id = l.owner_id
  where l.id = listing and l.status = 'published' and public.listing_is_live(l.owner_id, l.paid_until)
$$;
grant execute on function public.listing_seller(text) to anon, authenticated;
