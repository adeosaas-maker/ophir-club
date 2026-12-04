-- Ophir Club — schéma initial
-- Tables : profils (liés aux comptes), messages de contact, abonnés newsletter, agences.
-- Toutes les tables ont la sécurité au niveau des lignes (RLS) activée.

-- ---------- Profils ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role text not null default 'Acheteur'
    check (role in ('Acheteur', 'Agence immobilière', 'Concessionnaire automobile', 'Vendeur particulier')),
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create policy "Chacun lit son profil"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Chacun modifie son profil"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Création automatique du profil à l'inscription (données envoyées par le formulaire)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r text := coalesce(new.raw_user_meta_data ->> 'role', 'Acheteur');
begin
  if r not in ('Acheteur', 'Agence immobilière', 'Concessionnaire automobile', 'Vendeur particulier') then
    r := 'Acheteur';
  end if;
  insert into public.profiles (id, full_name, role, phone)
  values (
    new.id,
    left(new.raw_user_meta_data ->> 'full_name', 200),
    r,
    left(new.raw_user_meta_data ->> 'phone', 40)
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Messages de contact ----------
create table if not exists public.contact_messages (
  id bigint generated always as identity primary key,
  audience text not null check (audience in ('buyer', 'pro')),
  full_name text not null check (char_length(full_name) between 1 and 200),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 320),
  phone text check (char_length(phone) <= 40),
  company text check (char_length(company) <= 200),
  subject text not null check (char_length(subject) <= 200),
  message text not null check (char_length(message) between 10 and 5000),
  status text not null default 'nouveau' check (status in ('nouveau', 'en cours', 'traité')),
  created_at timestamptz not null default now()
);
alter table public.contact_messages enable row level security;

-- Les visiteurs peuvent envoyer un message, mais personne ne peut les lire depuis le site :
-- ils se consultent dans le tableau de bord Supabase.
create policy "Tout le monde peut envoyer un message"
  on public.contact_messages for insert to anon, authenticated
  with check (status = 'nouveau');

-- ---------- Newsletter ----------
create table if not exists public.newsletter_subscribers (
  id bigint generated always as identity primary key,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 320),
  created_at timestamptz not null default now()
);
create unique index if not exists newsletter_subscribers_email_key
  on public.newsletter_subscribers (lower(email));
alter table public.newsletter_subscribers enable row level security;

create policy "Tout le monde peut s'abonner"
  on public.newsletter_subscribers for insert to anon, authenticated
  with check (true);

-- ---------- Agences (annuaire) ----------
create table if not exists public.agencies (
  id bigint generated always as identity primary key,
  name text not null,
  category text not null check (category in ('Immobilier', 'Automobiles')),
  city text not null,
  country text not null,
  phone text,
  email text,
  website text,
  listings_count integer not null default 0 check (listings_count >= 0),
  published boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.agencies enable row level security;

-- Seules les fiches publiées sont visibles ; l'ajout et la modification se font
-- depuis le tableau de bord Supabase (pas depuis le site).
create policy "Fiches publiées visibles par tous"
  on public.agencies for select to anon, authenticated
  using (published = true);

-- La fonction du déclencheur ne doit pas être appelable directement depuis l'API
revoke execute on function public.handle_new_user() from public, anon, authenticated;
