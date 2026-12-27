alter table public.items
  drop constraint if exists items_deposit_amount_check,
  add constraint items_deposit_amount_check
    check (deposit_amount >= 0 and deposit_amount <= 10000000),
  drop constraint if exists items_max_borrow_days_check,
  add constraint items_max_borrow_days_check
    check (max_borrow_days is null or (max_borrow_days >= 1 and max_borrow_days <= 365));

alter table public.borrow_requests
  drop constraint if exists borrow_requests_deposit_agreed_check,
  add constraint borrow_requests_deposit_agreed_check
    check (deposit_agreed >= 0 and deposit_agreed <= 10000000);

grant select, insert, delete on table public.item_unavailability to authenticated;