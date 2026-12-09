-- Try to remove browser write grants owned by the migration role. Supabase's
-- managed Storage owner can retain its own grants, so the next migration adds
-- restrictive RLS policies as the definitive browser-write block.
revoke insert, update, delete, truncate, references, trigger
  on storage.objects from anon, authenticated;
grant select on storage.objects to anon, authenticated;
