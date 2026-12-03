import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.0';
import { json, preflight, sha256 } from '../_shared/http.ts';

const url = Deno.env.get('SUPABASE_URL')!;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const db = createClient(url, serviceKey);

Deno.serve(async (req) => {
  const options = preflight(req);
  if (options) return options;
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const body = await req.json();
    const email = String(body.email ?? '').trim().toLowerCase();
    const fullName = String(body.full_name ?? '').trim();
    const phone = String(body.phone ?? '').trim();
    const eventId = String(body.event_id ?? '');
    const institutionType = body.institution_type;
    const institutionName = String(body.institution_name ?? '').trim();
    const collegeIdPath = body.college_id_path ? String(body.college_id_path) : null;
    const srmNumber = body.srm_registration_number ? String(body.srm_registration_number).trim() : null;
    const authHeader = req.headers.get('Authorization');
    const verificationToken = String(body.verification_token ?? '');
    if (!authHeader || !verificationToken) return json({ error: 'Verified participant session and OTP token required.' }, 401);
    const token = authHeader.replace(/^Bearer\s+/i, '');
    const { data: userResult, error: userError } = await db.auth.getUser(token);
    if (userError || !userResult.user || userResult.user.email?.toLowerCase() !== email) {
      return json({ error: 'Sign in with the verified email before registering.' }, 401);
    }
    const { data: otp, error: otpError } = await db.from('email_otps')
      .select('id,verification_token_hash').eq('email', email).not('verified_at', 'is', null)
      .gt('verification_token_expires_at', new Date().toISOString())
      .order('verified_at', { ascending: false }).limit(1).maybeSingle();
    if (otpError) throw otpError;
    if (!otp) return json({ error: 'OTP verification expired; verify your email again.' }, 401);
    const tokenHash = await sha256(`${email}:${verificationToken}:${serviceKey}`);
    if (tokenHash !== otp.verification_token_hash) return json({ error: 'Invalid OTP verification token.' }, 401);
    if (!fullName || !phone || !institutionName || !eventId || !['SRM', 'NON_SRM'].includes(institutionType)) {
      return json({ error: 'Missing or invalid registration fields.' }, 400);
    }
    if (institutionType === 'SRM' && (!srmNumber || collegeIdPath)) return json({ error: 'SRM registration details are invalid.' }, 400);
    if (institutionType === 'NON_SRM' && (!collegeIdPath || srmNumber)) return json({ error: 'Non-SRM College ID is required.' }, 400);
    if (institutionType === 'NON_SRM') {
      const { data: config } = await db.from('registration_config').select('college_id_max_bytes,college_id_allow_pdf').eq('id', true).single();
      const { data: object, error: objectError } = await db.storage.from('college-ids').list('', { search: collegeIdPath!.split('/').pop(), limit: 2 });
      if (objectError || !object?.length) return json({ error: 'College ID upload was not found.' }, 400);
      const file = object[0];
      if (config && file.metadata?.size > config.college_id_max_bytes) return json({ error: 'College ID file exceeds the allowed size.' }, 400);
      const ext = collegeIdPath!.split('.').pop()?.toLowerCase();
      if (!['jpg', 'jpeg', 'png', ...(config?.college_id_allow_pdf ? ['pdf'] : [])].includes(ext ?? '')) {
        return json({ error: 'Unsupported College ID file type.' }, 400);
      }
    }

    const { data: event, error: eventError } = await db.from('events').select('id,fee_paise,capacity,registration_open,is_published')
      .eq('id', eventId).single();
    if (eventError || !event || !event.registration_open || !event.is_published) return json({ error: 'Event registration is closed.' }, 400);
    const { data: config } = await db.from('registration_config').select('srm_registration_regex,srm_institutions')
      .eq('id', true).single();
    if (institutionType === 'SRM' && !config?.srm_registration_regex) {
      return json({ error: 'SRM registration format has not been configured yet.' }, 409);
    }
    if (institutionType === 'SRM' && config?.srm_registration_regex && !new RegExp(config.srm_registration_regex).test(srmNumber!)) {
      return json({ error: 'SRM registration number does not match configured format.' }, 400);
    }
    if (institutionType === 'SRM' && config?.srm_institutions?.length && !config.srm_institutions.includes(institutionName)) {
      return json({ error: 'Select a configured SRM institution.' }, 400);
    }

    // Capacity and duplicate enforcement must be atomic in PostgreSQL. Keep this
    // endpoint disabled until the registration RPC/policy is installed.
    const { data: created, error: createError } = await db.rpc('create_pending_registration', {
      p_event_id: eventId, p_email: email, p_full_name: fullName, p_phone: phone,
      p_institution_type: institutionType, p_institution_name: institutionName,
      p_srm_registration_number: srmNumber, p_college_id_path: collegeIdPath,
      p_participant_user_id: userResult.user.id,
    });
    if (createError) throw createError;
    return json({ registration: created });
  } catch (error) {
    console.error('create-registration failed', error);
    return json({ error: 'Unable to create registration. Confirm backend migrations are applied.' }, 500);
  }
});
