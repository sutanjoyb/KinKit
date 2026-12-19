alter table public.profiles
  add column if not exists preferred_pickup_time time,
  add column if not exists preferred_return_time time;
