-- Comptes : informations complètes selon le type, acheteurs sans publication,
-- demandes envoyées visibles par l'acheteur, fiche agence créée pour vérification.

-- 1. Profil complet
alter table public.profiles
  add column if not exists registration_number text check (char_length(registration_number) <= 80),
  add column if not exists country text check (char_length(country) <= 80),
  add column if not exists city text check (char_length(city) <= 120),
  add column if not exists address text check (char_length(address) <= 300),
  add column if not exists job_title text check (char_length(job_title) <= 120),
  add column if not exists website text check (char_length(website) <= 300),
  add column if not exists logo_url text check (char_length(logo_url) <= 500),
  add column if not exists sells text check (sells in ('immobilier', 'automobile', 'les-deux'));
grant update (full_name, role, phone, company, updated_at, registration_number, country, city, address, job_title, website, logo_url, sells)
  on public.profiles to authenticated;

-- 2. Inscription : toutes les informations du formulaire vont dans le profil
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := new.raw_user_meta_data;
  r text := coalesce(m ->> 'role', 'Acheteur');
  s text := m ->> 'sells';
begin
  if r not in ('Acheteur', 'Agence immobilière', 'Concessionnaire automobile', 'Vendeur particulier') then r := 'Acheteur'; end if;
  if s not in ('immobilier', 'automobile', 'les-deux') then s := null; end if;
  insert into public.profiles (id, full_name, role, phone, company, registration_number, country, city, address, job_title, website, sells)
  values (new.id, left(m ->> 'full_name', 200), r, left(m ->> 'phone', 40), left(m ->> 'company', 200),
    left(m ->> 'registration_number', 80), left(m ->> 'country', 80), left(m ->> 'city', 120), left(m ->> 'address', 300),
    left(m ->> 'job_title', 120), left(m ->> 'website', 300), s);
  return new;
end $$;

-- 3. Un compte acheteur ne publie pas (il peut changer de type dans son profil)
create function public.can_sell() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role <> 'Acheteur')
$$;
revoke execute on function public.can_sell() from public, anon;
grant execute on function public.can_sell() to authenticated;

drop policy "Le vendeur crée ses annonces" on public.listings;
create policy "Le vendeur crée ses annonces" on public.listings for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select public.can_sell()));
drop policy "Le vendeur crée ses commandes" on public.orders;
create policy "Le vendeur crée ses commandes" on public.orders for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'en attente' and (select public.can_sell())
    and (listing_id is null or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = (select auth.uid()))));

-- 4. Demandes envoyées : l'acheteur connecté retrouve les siennes
alter table public.listing_messages add column if not exists sender_id uuid default auth.uid() references auth.users (id) on delete set null;
create index if not exists listing_messages_sender on public.listing_messages (sender_id);
create policy "L'acheteur lit ses demandes envoyées" on public.listing_messages for select to authenticated
  using (sender_id = (select auth.uid()));

-- 5. Fiche agence (annuaire) créée ou mise à jour depuis le profil, publiée après vérification par l'équipe
alter table public.agencies add column if not exists owner_id uuid unique references auth.users (id) on delete cascade;
create function public.sync_agency() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.role in ('Agence immobilière', 'Concessionnaire automobile') and coalesce(new.company, '') <> '' then
    insert into public.agencies (owner_id, name, category, city, country, phone, email, website)
    values (new.id, new.company, case when new.role = 'Agence immobilière' then 'Immobilier' else 'Automobiles' end,
      coalesce(new.city, ''), coalesce(new.country, ''), new.phone, (select email from auth.users where id = new.id), new.website)
    on conflict (owner_id) do update set name = excluded.name, category = excluded.category, city = excluded.city,
      country = excluded.country, phone = excluded.phone, website = excluded.website;
  end if;
  return new;
end $$;
create trigger profiles_sync_agency after insert or update on public.profiles
  for each row execute function public.sync_agency();
