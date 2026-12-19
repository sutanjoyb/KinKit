-- These grants provide schema and read access required by the client-facing catalog.
grant usage on schema public to anon, authenticated;
grant select on table public.items to anon, authenticated;
grant select on table public.localities to anon, authenticated;
grant select on table public.profiles to anon, authenticated;
grant select on table public.item_photos to anon, authenticated;

-- Row-level security applies the listing visibility policies to item queries.
alter table public.items enable row level security;

-- These policies show active listings publicly and owners' listings to their owners.
drop policy if exists "Anyone can view active items" on public.items;
create policy "Anyone can view active items"
  on public.items
  for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "Owners can view own items" on public.items;
create policy "Owners can view own items"
  on public.items
  for select
  to authenticated
  using (auth.uid() = owner_id);

-- These grants provide authenticated users the operations needed for item, photo, request, and availability workflows.
grant insert, update, delete on table public.items to authenticated;
grant insert, update, delete on table public.item_photos to authenticated;
grant select, insert, update, delete on table public.borrow_requests to authenticated;
grant select, insert, update, delete on table public.item_unavailability to authenticated;

-- These policies associate listing creation and edits with the authenticated owner.
drop policy if exists "Authenticated users can insert own items" on public.items;
create policy "Authenticated users can insert own items"
  on public.items
  for insert
  to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "Owners can update own items" on public.items;
create policy "Owners can update own items"
  on public.items
  for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "Owners can delete own items" on public.items;
create policy "Owners can delete own items"
  on public.items
  for delete
  to authenticated
  using (auth.uid() = owner_id);

-- These policies apply listing visibility and ownership rules to photo records.
alter table public.item_photos enable row level security;

drop policy if exists "Anyone can view item photos" on public.item_photos;
create policy "Anyone can view item photos"
  on public.item_photos
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Owners can manage own item photos" on public.item_photos;
create policy "Owners can manage own item photos"
  on public.item_photos
  for all
  to authenticated
  using (
    exists (
      select 1 from public.items
      where items.id = item_photos.item_id
        and items.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.items
      where items.id = item_photos.item_id
        and items.owner_id = auth.uid()
    )
  );

-- These grants and policies allow members to update their own profiles under row-level security.
grant usage on schema public to authenticated;
grant update on table public.profiles to authenticated;

alter table public.profiles enable row level security;

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- These columns store pickup, return, and contact details for request handoffs.
alter table public.borrow_requests
  add column if not exists pickup_location text,
  add column if not exists return_location text,
  add column if not exists handoff_time text,
  add column if not exists owner_contact_phone text,
  add column if not exists owner_handoff_note text;

-- This column stores each member's phone number for requests and handoff coordination.
alter table public.profiles
add column if not exists phone_number text;

-- This column stores a neighbourhood or residence label for local handoff coordination.
alter table public.profiles
add column if not exists home_place text;

-- These columns store agreed pickup and return times for approved requests.
alter table public.borrow_requests
  add column if not exists pickup_at timestamptz,
  add column if not exists return_at timestamptz;

-- This function completes a return atomically after the lender verifies the borrower's return.
create or replace function public.confirm_borrow_return(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_item_id uuid;
  v_start_date date;
  v_end_date date;
  v_status public.borrow_status;
  v_owner_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required to confirm a return.';
  end if;

  select br.item_id, br.start_date, br.end_date, br.status, i.owner_id
    into v_item_id, v_start_date, v_end_date, v_status, v_owner_id
    from public.borrow_requests br
    join public.items i on i.id = br.item_id
    where br.id = p_request_id
    for update of br;

  if not found then
    raise exception 'Borrow request not found.';
  end if;

  if v_owner_id <> auth.uid() then
    raise exception 'Only the lender can confirm this return.';
  end if;

  if v_status <> 'returned_by_borrower' then
    raise exception 'The borrower must mark the item returned first.';
  end if;

  update public.borrow_requests
    set status = 'completed',
        completed_at = now()
    where id = p_request_id;

  delete from public.item_unavailability
    where item_id = v_item_id
      and start_date = v_start_date
      and end_date = v_end_date
      and reason = 'booked';
end;
$$;

-- These grants limit the return-confirmation function to signed-in users.
revoke all on function public.confirm_borrow_return(uuid) from public;
grant execute on function public.confirm_borrow_return(uuid) to authenticated;

-- These columns store member-preferred times as defaults for the lender's handoff form.
alter table public.profiles
  add column if not exists preferred_pickup_time time,
  add column if not exists preferred_return_time time;
