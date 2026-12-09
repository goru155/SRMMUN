
-- Storage setup migration: create the two buckets and allow public-site reads.
-- Public creative assets can be read by anyone; private identity documents
-- remain inaccessible to browser roles until audited Edge Function access is added.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('fest-public', 'fest-public', true, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('college-ids', 'college-ids', false, 5242880,
    array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Grant SELECT and use RLS to limit visible object metadata to the public bucket.
-- The managed Storage table owner may retain other grants; later policies deny writes.
grant select on storage.objects to anon, authenticated;
create policy public_fest_assets_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'fest-public');

-- Do not grant INSERT, UPDATE, or DELETE. Public uploads and private ID access
-- will be mediated by role-checked Edge Functions in a later milestone.
