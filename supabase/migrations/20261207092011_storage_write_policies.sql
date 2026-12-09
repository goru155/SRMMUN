-- Explicit restrictive policies keep browser roles from writing Storage even
-- if a permissive upload policy is accidentally added later. Trusted Edge
-- Functions use the service role and bypass RLS.
create policy storage_block_browser_insert on storage.objects
  as restrictive for insert to anon, authenticated with check (false);
create policy storage_block_browser_update on storage.objects
  as restrictive for update to anon, authenticated using (false) with check (false);
create policy storage_block_browser_delete on storage.objects
  as restrictive for delete to anon, authenticated using (false);
