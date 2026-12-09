-- The Edge Function decides whether a PDF is allowed from registration_config.
-- Allow PDF at the bucket level so organizers can enable the option later;
-- browser access remains blocked by the private bucket and restrictive RLS.
update storage.buckets
set allowed_mime_types = array['image/jpeg', 'image/png', 'application/pdf']
where id = 'college-ids';
