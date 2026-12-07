-- Immobilier : surface du terrain et situation juridique déclarées par le vendeur (filtres du catalogue)
alter table public.listings
  add column if not exists land_area integer check (land_area is null or land_area between 0 and 100000000),
  add column if not exists legal_status text check (legal_status is null or legal_status in ('Titre foncier', 'Bail', 'Délibération ou permis d’occuper', 'Autre'));
grant insert (land_area, legal_status) on public.listings to authenticated;
grant update (land_area, legal_status) on public.listings to authenticated;
