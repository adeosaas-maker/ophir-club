-- Prix des mises en avant en FCFA, alignés sur la page « Vendre avec nous ».
alter table public.orders drop constraint orders_cur_check;
alter table public.orders alter column cur set default 'XOF';
alter table public.orders add constraint orders_cur_check check (cur in ('XOF'));

create or replace function public.order_price() returns trigger language plpgsql set search_path = '' as $$
begin
  new.cur := 'XOF';
  new.amount := case
    when new.product = 'top' and new.days = 7 then 25000
    when new.product = 'top' and new.days = 30 then 90000
    when new.product = 'une' and new.days = 7 then 100000
    when new.product = 'une' and new.days = 30 then 350000
    when new.product = 'premium' and new.days = 30 then 400000
    else null end;
  if new.amount is null then raise exception 'Offre inconnue'; end if;
  return new;
end $$;
