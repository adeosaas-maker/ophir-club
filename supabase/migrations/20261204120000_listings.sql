-- Ophir Club : annonces, demandes de contact, commandes de mise en avant, photos.

alter table public.profiles add column if not exists company text check (char_length(company) <= 200);

create table public.listings (
  id text primary key default ('a' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 11)),
  owner_id uuid references auth.users (id) on delete cascade,
  kind text not null check (kind in ('immobilier', 'automobiles', 'location-vacances', 'location-vehicules')),
  title text not null check (char_length(title) between 3 and 120),
  description text not null default '' check (char_length(description) <= 8000),
  place text not null check (char_length(place) between 2 and 120),
  country text not null check (char_length(country) between 2 and 80),
  dest text,
  type text not null check (char_length(type) <= 80),
  brand text check (char_length(brand) <= 80),
  amount numeric not null check (amount > 0),
  cur text not null check (cur in ('XOF', 'EUR', 'USD', 'MAD')),
  beds int check (beds between 0 and 100),
  baths int check (baths between 0 and 100),
  guests int check (guests between 0 and 200),
  area int check (area between 0 and 10000000),
  year int check (year between 1900 and 2100),
  km int check (km between 0 and 10000000),
  driver boolean,
  amen text[] not null default '{}',
  images text[] not null default '{}' check (cardinality(images) <= 30),
  badges text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published', 'paused')),
  featured_until timestamptz,  -- « À la une » sur l'accueil
  top_until timestamptz,       -- en tête des résultats
  premium_until timestamptz,   -- badge Premium
  views int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index listings_kind_status on public.listings (kind, status);
create index listings_owner on public.listings (owner_id);
alter table public.listings enable row level security;

create policy "Annonces publiées visibles par tous" on public.listings for select using (status = 'published' or owner_id = (select auth.uid()));
create policy "Le vendeur crée ses annonces" on public.listings for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Le vendeur modifie ses annonces" on public.listings for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Le vendeur supprime ses annonces" on public.listings for delete to authenticated using (owner_id = (select auth.uid()));

-- Les mises en avant, badges et vues ne se modifient pas depuis le navigateur.
revoke insert, update on public.listings from anon, authenticated;
grant insert (owner_id, kind, title, description, place, country, dest, type, brand, amount, cur, beds, baths, guests, area, year, km, driver, amen, images, status)
  on public.listings to authenticated;
grant update (kind, title, description, place, country, dest, type, brand, amount, cur, beds, baths, guests, area, year, km, driver, amen, images, status, updated_at)
  on public.listings to authenticated;

-- Compteur de vues (seule écriture publique, limitée à +1)
create function public.count_listing_view(listing text) returns void
language sql security definer set search_path = '' as $$
  update public.listings set views = views + 1 where id = listing and status = 'published';
$$;
revoke execute on function public.count_listing_view(text) from public;
grant execute on function public.count_listing_view(text) to anon, authenticated;

-- Demandes envoyées aux vendeurs depuis la page d'une annonce
create table public.listing_messages (
  id bigint generated always as identity primary key,
  listing_id text not null references public.listings (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 200),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 320),
  phone text check (char_length(phone) <= 40),
  message text not null check (char_length(message) between 10 and 5000),
  created_at timestamptz not null default now()
);
create index listing_messages_listing on public.listing_messages (listing_id);
alter table public.listing_messages enable row level security;
create policy "Tout visiteur peut écrire au vendeur" on public.listing_messages for insert to anon, authenticated
  with check (exists (select 1 from public.listings l where l.id = listing_id and l.status = 'published'));
create policy "Le vendeur lit ses demandes" on public.listing_messages for select to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = (select auth.uid())));

-- Commandes de mise en avant (le paiement sera branché plus tard, côté serveur)
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  listing_id text not null references public.listings (id) on delete cascade,
  product text not null check (product in ('une', 'top', 'premium')),
  days int not null check (days in (7, 30)),
  amount numeric not null check (amount > 0),
  cur text not null default 'EUR' check (cur in ('EUR')), -- passé en XOF ensuite
  status text not null default 'en attente' check (status in ('en attente', 'payée', 'annulée')),
  method text check (method in ('carte', 'mobile-money', 'virement')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index orders_owner on public.orders (owner_id);
create index orders_listing on public.orders (listing_id);
alter table public.orders enable row level security;
create policy "Le vendeur voit ses commandes" on public.orders for select to authenticated using (owner_id = (select auth.uid()));
create policy "Le vendeur crée ses commandes" on public.orders for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'en attente'
    and exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = (select auth.uid())));
create policy "Le vendeur choisit le moyen de paiement" on public.orders for update to authenticated
  using (owner_id = (select auth.uid()) and status = 'en attente') with check (owner_id = (select auth.uid()));
revoke insert, update on public.orders from anon, authenticated;
grant insert (listing_id, product, days, amount) on public.orders to authenticated;
grant update (method) on public.orders to authenticated;

-- Le prix d'une commande est fixé par la base, pas par le navigateur.
create function public.order_price() returns trigger language plpgsql set search_path = '' as $$
begin
  new.amount := case
    when new.product = 'une' and new.days = 7 then 49
    when new.product = 'une' and new.days = 30 then 149
    when new.product = 'top' and new.days = 7 then 29
    when new.product = 'top' and new.days = 30 then 89
    when new.product = 'premium' and new.days = 30 then 199
    else null end;
  if new.amount is null then raise exception 'Offre inconnue'; end if;
  return new;
end $$;
create trigger orders_price before insert on public.orders for each row execute function public.order_price();

-- Photos des annonces : dossier = identifiant du vendeur
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy "Le vendeur ajoute ses photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Le vendeur supprime ses photos" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
