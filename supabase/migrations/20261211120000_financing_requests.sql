-- Demandes de financement envoyées depuis la page d'une annonce à vendre (immobilier ou automobile).
-- Chaque demande est enregistrée avec la date, l'annonce et le montant, puis suivie par l'administration
-- (envoyée, contactée, acceptée, signée, refusée) pour le rapport mensuel à la banque partenaire.

create table if not exists public.financing_requests (
  id bigint generated always as identity primary key,
  listing_id text references public.listings (id) on delete set null,
  listing_title text,
  listing_amount numeric,
  listing_cur text,
  full_name text not null check (char_length(full_name) between 1 and 200),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 320),
  phone text check (char_length(phone) <= 40),
  residence text check (char_length(residence) <= 100),
  loan_amount numeric not null check (loan_amount > 0 and loan_amount < 1e13),
  down_payment numeric check (down_payment >= 0 and down_payment < 1e13),
  cur text not null check (cur in ('XOF', 'EUR', 'USD', 'MAD')),
  duration_years int check (duration_years between 1 and 30),
  message text check (char_length(message) <= 2000),
  status text not null default 'envoyée' check (status in ('envoyée', 'contactée', 'acceptée', 'signée', 'refusée')),
  note text check (char_length(note) <= 2000),
  sender_id uuid references auth.users (id) on delete set null,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists financing_requests_created on public.financing_requests (created_at desc);
create index if not exists financing_requests_ip on public.financing_requests (ip_hash, created_at);
alter table public.financing_requests enable row level security;

drop policy if exists "Tout visiteur peut demander un financement" on public.financing_requests;
create policy "Tout visiteur peut demander un financement" on public.financing_requests for insert to anon, authenticated
  with check (exists (select 1 from public.listings l where l.id = listing_id and l.status = 'published' and l.kind in ('immobilier', 'automobiles')));

-- Le serveur fixe lui-même la date, le statut, l'annonce (titre, prix) et l'empreinte ; limites anti-robots
create or replace function public.financing_requests_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare l record;
begin
  select title, amount, cur into l from public.listings where id = new.listing_id;
  new.listing_title := l.title;
  new.listing_amount := l.amount;
  new.listing_cur := l.cur;
  new.status := 'envoyée';
  new.note := null;
  new.sender_id := auth.uid();
  new.ip_hash := public.client_fingerprint();
  new.created_at := now();
  new.updated_at := now();
  if new.ip_hash is not null and (select count(*) from public.financing_requests where ip_hash = new.ip_hash and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'TROP_DE_MESSAGES';
  end if;
  if (select count(*) from public.financing_requests where listing_id = new.listing_id and lower(email) = lower(new.email) and created_at > now() - interval '1 day') >= 2 then
    raise exception 'TROP_DE_MESSAGES';
  end if;
  if (select count(*) from public.financing_requests where created_at > now() - interval '1 hour') >= 300 then
    raise exception 'TROP_DE_MESSAGES';
  end if;
  return new;
end $$;
drop trigger if exists financing_requests_guard on public.financing_requests;
create trigger financing_requests_guard before insert on public.financing_requests for each row execute function public.financing_requests_guard();
revoke execute on function public.financing_requests_guard() from public, anon, authenticated;

-- Administration : liste, changement de statut (avec note), suppression
create or replace function public.admin_financing() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return coalesce((select json_agg(f order by f.created_at desc) from (
    select id, listing_id, listing_title, listing_amount, listing_cur, full_name, email, phone, residence, loan_amount,
      down_payment, cur, duration_years, message, status, note, created_at, updated_at
    from public.financing_requests) f), '[]');
end $$;

create or replace function public.admin_set_financing_status(request bigint, new_status text, new_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  update public.financing_requests
    set status = new_status, note = coalesce(new_note, note), updated_at = now()
    where id = request;
end $$;

create or replace function public.admin_delete_financing(request bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  delete from public.financing_requests where id = request;
end $$;

revoke execute on function public.admin_financing(), public.admin_set_financing_status(bigint, text, text), public.admin_delete_financing(bigint) from public, anon;
grant execute on function public.admin_financing(), public.admin_set_financing_status(bigint, text, text), public.admin_delete_financing(bigint) to authenticated;
