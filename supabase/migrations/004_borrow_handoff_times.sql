alter table public.borrow_requests
  add column if not exists pickup_at timestamptz,
  add column if not exists return_at timestamptz;
