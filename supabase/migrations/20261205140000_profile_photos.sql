-- Photos de profil (tous les comptes) et logos (agences et concessionnaires)

alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles drop constraint if exists profiles_avatar_url_check;
alter table public.profiles add constraint profiles_avatar_url_check
  check (avatar_url is null or avatar_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/profile-photos/');
alter table public.profiles drop constraint if exists profiles_logo_url_check;
alter table public.profiles add constraint profiles_logo_url_check
  check (logo_url is null or logo_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/profile-photos/');
grant update (avatar_url, logo_url) on public.profiles to authenticated;

-- Espace de stockage : un dossier par compte
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-photos', 'profile-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy "Chacun ajoute ses photos de profil" on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-photos' and ((storage.foldername(name))[1] = (select auth.uid())::text
    or ((storage.foldername(name))[1] = (select public.acting_owner())::text and (select public.can_manage()))));
create policy "Chacun supprime ses photos de profil" on storage.objects for delete to authenticated
  using (bucket_id = 'profile-photos' and ((storage.foldername(name))[1] = (select auth.uid())::text
    or ((storage.foldername(name))[1] = (select public.acting_owner())::text and (select public.can_manage()))));

-- Logo dans l'annuaire des agences
alter table public.agencies add column if not exists logo_url text;
create or replace function public.sync_agency() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.role in ('Agence immobilière', 'Concessionnaire automobile') and coalesce(new.company, '') <> '' then
    insert into public.agencies (owner_id, name, category, city, country, phone, email, website, logo_url)
    values (new.id, new.company, case when new.role = 'Agence immobilière' then 'Immobilier' else 'Automobiles' end,
      coalesce(new.city, ''), coalesce(new.country, ''), new.phone, (select email from auth.users where id = new.id), new.website, new.logo_url)
    on conflict (owner_id) do update set name = excluded.name, category = excluded.category, city = excluded.city,
      country = excluded.country, phone = excluded.phone, website = excluded.website, logo_url = excluded.logo_url;
  end if;
  return new;
end $$;

-- Logos affichés sur les cartes d'annonces : vendeurs professionnels ayant des annonces en ligne
create or replace function public.seller_logos() returns table (owner_id uuid, name text, logo text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.company, p.logo_url from public.profiles p
  where p.role in ('Agence immobilière', 'Concessionnaire automobile') and p.logo_url is not null
    and exists (select 1 from public.listings l where l.owner_id = p.id and l.status = 'published')
$$;
grant execute on function public.seller_logos() to anon, authenticated;

-- Vendeur d'une annonce : avec sa photo et son logo
create or replace function public.listing_seller(listing text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'name', case when p.role in ('Agence immobilière', 'Concessionnaire automobile') and coalesce(p.company, '') <> '' then p.company
                 else nullif(trim(split_part(coalesce(p.full_name, ''), ' ', 1) || ' ' || coalesce(left(nullif(split_part(coalesce(p.full_name, ''), ' ', 2), ''), 1) || '.', '')), '') end,
    'role', p.role, 'city', p.city, 'country', p.country, 'phone', p.phone, 'since', p.created_at,
    'avatar', p.avatar_url,
    'logo', case when p.role in ('Agence immobilière', 'Concessionnaire automobile') then p.logo_url end,
    'listings', (select count(*) from public.listings x where x.owner_id = l.owner_id and x.status = 'published' and public.listing_is_live(x.owner_id, x.paid_until)),
    'agency', (select a.id from public.agencies a where a.owner_id = l.owner_id and a.published)
  )
  from public.listings l join public.profiles p on p.id = l.owner_id
  where l.id = listing and l.status = 'published' and public.listing_is_live(l.owner_id, l.paid_until)
$$;

-- Compte connecté : avec sa photo
create or replace function public.my_account() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'owner', public.acting_owner(),
    'team_role', public.team_role(),
    'seller', public.can_sell(),
    'company', (select coalesce(p.company, p.full_name) from public.profiles p where p.id = public.acting_owner()),
    'owner_role', (select p.role from public.profiles p where p.id = public.acting_owner()),
    'avatar', (select p.avatar_url from public.profiles p where p.id = auth.uid())
  )
$$;

-- Équipe : avec les photos des membres
drop function if exists public.team_list();
create function public.team_list() returns table (id uuid, email text, role text, full_name text, joined_at timestamptz, created_at timestamptz, is_me boolean, avatar text)
language sql stable security definer set search_path = '' as $$
  select t.id, t.email, t.role, p.full_name, t.joined_at, t.created_at, t.user_id = auth.uid(), p.avatar_url
  from public.team_members t left join public.profiles p on p.id = t.user_id
  where t.owner_id = public.acting_owner() and public.can_manage()
  order by t.created_at
$$;
revoke execute on function public.team_list() from public, anon;
grant execute on function public.team_list() to authenticated;
