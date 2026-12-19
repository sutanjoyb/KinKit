-- The extension supports range-overlap indexing, and the search path resolves schema objects.
create extension if not exists btree_gist with schema extensions;
set search_path to public, extensions;

-- This helper converts inclusive borrowing dates into ranges for the overlap constraint.
create or replace function public.inclusive_daterange(p_start date, p_end date)
returns daterange
language sql
immutable
strict
as $$
  select daterange(p_start, p_end + 1, '[)');
$$;

-- This cleanup removes existing application data and schema objects before rebuilding the schema.
drop table if exists public.moderation_reports cascade;
drop table if exists public.notifications cascade;
drop table if exists public.reviews cascade;
drop table if exists public.borrow_requests cascade;
drop table if exists public.item_unavailability cascade;
drop table if exists public.item_photos cascade;
drop table if exists public.items cascade;
drop table if exists public.profiles cascade;
drop table if exists public.localities cascade;

drop type if exists public.report_status cascade;
drop type if exists public.report_target_type cascade;
drop type if exists public.unavailability_reason cascade;
drop type if exists public.borrow_status cascade;
drop type if exists public.item_condition cascade;
drop type if exists public.item_category cascade;

-- These enums define the controlled values for listing, borrowing, availability, and moderation states.
create type public.item_category as enum (
  'tools',
  'ladders_outdoor',
  'books_media',
  'camping_travel',
  'kitchen_appliances',
  'other'
);

create type public.item_condition as enum (
  'new',
  'like_new',
  'good',
  'fair'
);

create type public.borrow_status as enum (
  'pending',
  'approved',
  'rejected',
  'cancelled',
  'active',
  'returned_by_borrower',
  'completed',
  'disputed'
);

create type public.unavailability_reason as enum (
  'owner_block',
  'booked'
);

create type public.report_target_type as enum (
  'user',
  'item',
  'borrow_request'
);

create type public.report_status as enum (
  'open',
  'under_review',
  'resolved',
  'dismissed'
);

-- The locality table stores neighbourhoods associated with members and listings.
create table public.localities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null,
  postal_code text,
  created_at timestamptz not null default now(),
  unique (name, city)
);

-- The profiles table stores member details linked directly to Supabase Auth users.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  avatar_url text,
  locality_id uuid references public.localities (id) on delete set null,
  contact_preference text not null default 'in_app',
  contact_details text,
  bio text,
  is_suspended boolean not null default false,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- This function creates a profile whenever Supabase Auth registers a new account.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

-- The trigger setup remains idempotent when this schema is reapplied.
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- The items table stores shareable listings, ownership, location, and borrowing terms.
create table public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  locality_id uuid not null references public.localities (id) on delete restrict,
  title text not null,
  description text not null,
  category public.item_category not null default 'other',
  condition public.item_condition not null default 'good',
  borrowing_conditions text,
  deposit_amount numeric(10, 2) not null default 0 check (deposit_amount >= 0),
  max_borrow_days int check (max_borrow_days is null or max_borrow_days > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- The item_photos table links listings to uploaded photo paths and display order.
create table public.item_photos (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  storage_path text not null,
  display_order int not null default 0,
  created_at timestamptz not null default now()
);

-- The table tracks owner blocks and bookings while preventing overlapping ranges per item.
create table public.item_unavailability (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  reason public.unavailability_reason not null default 'owner_block',
  created_at timestamptz not null default now(),
  constraint valid_date_range check (end_date >= start_date),
  constraint no_overlapping_unavailability exclude using gist (
    item_id with =,
    public.inclusive_daterange(start_date, end_date) with &&
  )
);

-- The borrow_requests table stores borrowers, request status, and requested dates.
create table public.borrow_requests (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  borrower_id uuid not null references public.profiles (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  due_date date not null,
  status public.borrow_status not null default 'pending',
  deposit_agreed numeric(10, 2) not null default 0 check (deposit_agreed >= 0),
  borrower_message text,
  owner_note text,
  pickup_condition_note text,
  return_condition_note text,
  picked_up_at timestamptz,
  returned_by_borrower_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint valid_borrow_dates check (end_date >= start_date and due_date >= start_date)
);

-- This function rejects requests where the borrower also owns the requested item.
create or replace function public.prevent_self_borrow()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_owner_id uuid;
begin
  select owner_id into v_owner_id from public.items where id = new.item_id;
  if v_owner_id = new.borrower_id then
    raise exception 'Borrowers cannot request their own item';
  end if;
  return new;
end;
$$;

-- This trigger enforces the self-borrow rule on inserts and item or borrower changes.
create trigger trg_prevent_self_borrow
  before insert or update of item_id, borrower_id on public.borrow_requests
  for each row execute function public.prevent_self_borrow();

-- The reviews table allows each participant one rating for a completed request.
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  borrow_request_id uuid not null references public.borrow_requests (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id) on delete cascade,
  reviewee_id uuid not null references public.profiles (id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  constraint distinct_reviewer_reviewee check (reviewer_id <> reviewee_id),
  unique (borrow_request_id, reviewer_id)
);

-- The notifications table stores user-specific messages and their read state.
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text not null,
  link_path text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- The moderation_reports table records reports about users, items, or requests.
create table public.moderation_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type public.report_target_type not null,
  target_id uuid not null,
  reason text not null,
  status public.report_status not null default 'open',
  moderator_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- These indexes speed up locality, ownership, status, and unread-notification lookups.
create index idx_profiles_locality on public.profiles (locality_id);
create index idx_items_locality_active on public.items (locality_id, is_active);
create index idx_items_owner on public.items (owner_id);
create index idx_items_category on public.items (category);
create index idx_borrow_requests_item_status on public.borrow_requests (item_id, status);
create index idx_borrow_requests_borrower on public.borrow_requests (borrower_id);
create index idx_notifications_user_unread on public.notifications (user_id, is_read, created_at desc);
create index idx_moderation_reports_status on public.moderation_reports (status, created_at desc);

-- Row-level security requires policies before application roles can access these tables.
alter table public.localities enable row level security;
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.item_photos enable row level security;
alter table public.item_unavailability enable row level security;
alter table public.borrow_requests enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.moderation_reports enable row level security;

-- This helper lets policies check administrator privileges without exposing privileged rows.
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select coalesce(
    (select is_admin from public.profiles where id = auth.uid()),
    false
  );
$$;

-- These policies make locality options discoverable and reserve locality management for admins.
create policy "Anyone can view localities"
  on public.localities for select
  to anon, authenticated
  using (true);

create policy "Admins can manage localities"
  on public.localities for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- These policies enable profile discovery and limit profile edits to the authenticated owner.
create policy "Anyone can view profiles"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- These policies expose active listings publicly and limit listing changes to their owners.
create policy "Anyone can view active items"
  on public.items for select
  to anon, authenticated
  using (is_active = true);

create policy "Owners can view all their own items (even inactive)"
  on public.items for select
  to authenticated
  using (owner_id = auth.uid());

create policy "Authenticated users can list items as themselves"
  on public.items for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "Owners can update their own items"
  on public.items for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "Owners can delete their own items"
  on public.items for delete
  to authenticated
  using (owner_id = auth.uid());

-- These policies show photos for visible listings and let owners manage their own photos.
create policy "Anyone can view photos of visible items"
  on public.item_photos for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.items
      where items.id = item_photos.item_id
      and (items.is_active = true or items.owner_id = auth.uid())
    )
  );

create policy "Owners can add photos to their own items"
  on public.item_photos for insert
  to authenticated
  with check (
    exists (
      select 1 from public.items
      where items.id = item_photos.item_id
      and items.owner_id = auth.uid()
    )
  );

create policy "Owners can delete photos from their own items"
  on public.item_photos for delete
  to authenticated
  using (
    exists (
      select 1 from public.items
      where items.id = item_photos.item_id
      and items.owner_id = auth.uid()
    )
  );

-- These policies expose availability and let only item owners manage date blocks.
create policy "Anyone can view item unavailability"
  on public.item_unavailability for select
  to anon, authenticated
  using (true);

create policy "Owners can manage unavailability for their own items"
  on public.item_unavailability for all
  to authenticated
  using (
    exists (
      select 1 from public.items
      where items.id = item_unavailability.item_id
      and items.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.items
      where items.id = item_unavailability.item_id
      and items.owner_id = auth.uid()
    )
  );

-- These policies restrict request access to authenticated borrowers and item owners.
create policy "Borrowers and item owners can view relevant requests"
  on public.borrow_requests for select
  to authenticated
  using (
    borrower_id = auth.uid()
    or exists (
      select 1 from public.items
      where items.id = borrow_requests.item_id
      and items.owner_id = auth.uid()
    )
  );

create policy "Authenticated users can request active items"
  on public.borrow_requests for insert
  to authenticated
  with check (
    borrower_id = auth.uid()
    and status = 'pending'
    and exists (
      select 1 from public.items
      where items.id = borrow_requests.item_id
      and items.is_active = true
    )
  );

create policy "Borrowers and owners can update their requests"
  on public.borrow_requests for update
  to authenticated
  using (
    borrower_id = auth.uid()
    or exists (
      select 1 from public.items
      where items.id = borrow_requests.item_id
      and items.owner_id = auth.uid()
    )
  );

-- These policies publish reviews and permit participants in completed requests to submit them.
create policy "Anyone can view reviews"
  on public.reviews for select
  to anon, authenticated
  using (true);

create policy "Participants can review completed requests"
  on public.reviews for insert
  to authenticated
  with check (
    reviewer_id = auth.uid()
    and exists (
      select 1 from public.borrow_requests br
      join public.items i on i.id = br.item_id
      where br.id = reviews.borrow_request_id
      and br.status = 'completed'
      and (
        (br.borrower_id = auth.uid() and i.owner_id = reviews.reviewee_id)
        or (i.owner_id = auth.uid() and br.borrower_id = reviews.reviewee_id)
      )
    )
  );

-- These policies keep notifications private to recipients and let them mark messages as read.
create policy "Users can view their own notifications"
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users can mark their own notifications read"
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- These policies let members submit and view reports while reserving review actions for admins.
create policy "Authenticated users can submit reports"
  on public.moderation_reports for insert
  to authenticated
  with check (reporter_id = auth.uid());

create policy "Users can view own reports; admins view all"
  on public.moderation_reports for select
  to authenticated
  using (reporter_id = auth.uid() or public.is_admin());

create policy "Admins can update reports"
  on public.moderation_reports for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
