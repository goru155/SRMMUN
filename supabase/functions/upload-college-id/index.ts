import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.0';
import { json, preflight } from '../_shared/http.ts';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const allowedMimeTypes = new Set(['image/jpeg', 'image/png']);

Deno.serve(async (req) => {
  const options = preflight(req);
  if (options) return options;
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
    if (!token) return json({ error: 'Sign in with your verified email before uploading.' }, 401);
    const { data: auth, error: authError } = await db.auth.getUser(token);
    if (authError || !auth.user || !auth.user.email_confirmed_at) return json({ error: 'Verified participant session required.' }, 401);

    // A staff profile must never be treated as a participant identity.
    const { data: staff, error: staffError } = await db.from('profiles').select('id').eq('id', auth.user.id).maybeSingle();
    if (staffError) throw staffError;
    if (staff) return json({ error: 'Staff accounts cannot submit participant documents.' }, 403);

    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return json({ error: 'Choose a College ID image to upload.' }, 400);
    const { data: config, error: configError } = await db.from('registration_config')
      .select('college_id_max_bytes,college_id_allow_pdf').eq('id', true).single();
    if (configError) throw configError;
    if (file.size === 0 || file.size > config.college_id_max_bytes) return json({ error: 'The file must be non-empty and within the allowed size.' }, 400);

    const mimeTypes = new Set(allowedMimeTypes);
    if (config.college_id_allow_pdf) mimeTypes.add('application/pdf');
    if (!mimeTypes.has(file.type)) return json({ error: 'Upload a JPG or PNG image.' }, 400);
    const extension = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/png' ? 'png' : 'pdf';
    const path = `${auth.user.id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await db.storage.from('college-ids').upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (uploadError) throw uploadError;
    return json({ path, size: file.size, contentType: file.type });
  } catch (error) {
    console.error('upload-college-id failed', error);
    return json({ error: 'Unable to securely upload the College ID.' }, 500);
  }
});
