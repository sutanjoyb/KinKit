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

revoke all on function public.confirm_borrow_return(uuid) from public;
grant execute on function public.confirm_borrow_return(uuid) to authenticated;
