-- This policy allows public display of photos stored in the item-photos bucket.
create policy "Public read access for item photos"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'item-photos');

-- This policy restricts uploads to signed-in users and folders named for their user ID.
create policy "Authenticated users can upload own item photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'item-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- This policy restricts photo replacements to the authenticated folder owner.
create policy "Users can update own item photos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'item-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'item-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- This policy restricts photo deletion to the authenticated folder owner.
create policy "Users can delete own item photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'item-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );