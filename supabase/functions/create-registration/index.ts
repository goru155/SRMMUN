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
    const department = String(body.department ?? '').trim();
    const yearOfStudy = body.year_of_study == null ? null : Number(body.year_of_study);
    const portfolioPreference = String(body.portfolio_preference ?? '').trim();
    const eventId = String(body.event_id ?? '');
    const institutionType = body.institution_type;
    const institutionName = String(body.institution_name ?? '').trim();
    if (body.college_id_path) return json({ error: 'College ID uploads are not part of this registration.' }, 400);
    const srmNumber = body.srm_registration_number ? String(body.srm_registration_number).trim() : null;
    const verificationToken = String(body.verification_token ?? '');
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !verificationToken) return json({ error: 'Verified participant session and OTP token required.' }, 401);

    const bearerToken = authHeader.replace(/^Bearer\s+/i, '');
    const { data: auth, error: authError } = await db.auth.getUser(bearerToken);
    if (authError || !auth.user || auth.user.email?.toLowerCase() !== email || !auth.user.email_confirmed_at) {
      return json({ error: 'Sign in with the verified email before registering.' }, 401);
    }
    const { data: staff, error: staffError } = await db.from('profiles').select('id').eq('id', auth.user.id).maybeSingle();
    if (staffError) throw staffError;
    if (staff) return json({ error: 'Staff accounts cannot create participant registrations.' }, 403);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || fullName.length < 2 || phone.replace(/\D/g, '').length < 10
      || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(eventId)
      || (yearOfStudy != null && (!Number.isInteger(yearOfStudy) || yearOfStudy < 1 || yearOfStudy > 10))
      || portfolioPreference.length > 160 || !institutionName || !['SRM', 'NON_SRM'].includes(institutionType)) {
      return json({ error: 'Check the required registration fields and try again.' }, 400);
    }
    if (institutionType === 'SRM' && !srmNumber) return json({ error: 'SRM registration details are required.' }, 400);
    if (institutionType === 'NON_SRM' && srmNumber) {
      return json({ error: 'Non-SRM delegates should provide their college name only.' }, 400);
    }

    const { data: config, error: configError } = await db.from('registration_config')
      .select('srm_registration_regex,srm_institutions,non_srm_institution_mode,non_srm_institutions')
      .eq('id', true).single();
    if (configError) throw configError;
    if (institutionType === 'SRM') {
      if (!config.srm_registration_regex) return json({ error: 'SRM registration rules have not been configured yet.' }, 409);
      let rule: RegExp;
      try { rule = new RegExp(config.srm_registration_regex); }
      catch { return json({ error: 'SRM registration rules need organizer review.' }, 503); }
      if (!rule.test(srmNumber!)) return json({ error: 'SRM registration number does not match the configured format.' }, 400);
      if (config.srm_institutions.length && !config.srm_institutions.includes(institutionName)) {
        return json({ error: 'Select an approved SRM campus.' }, 400);
      }
    } else if (config.non_srm_institution_mode === 'SEARCHABLE_LIST'
      && !config.non_srm_institutions.includes(institutionName)) {
      return json({ error: 'Select an approved institution.' }, 400);
    }

    const tokenHash = await sha256(`${email}:${verificationToken}:${serviceKey}`);
    const { data, error: createError } = await db.rpc('create_pending_registration', {
      p_event_id: eventId,
      p_email: email,
      p_full_name: fullName,
      p_phone: phone,
      p_department: department,
      p_year_of_study: yearOfStudy,
      p_portfolio_preference: portfolioPreference,
      p_institution_type: institutionType,
      p_institution_name: institutionName,
      p_srm_registration_number: srmNumber,
      p_college_id_path: null,
      p_participant_user_id: auth.user.id,
      p_verification_token_hash: tokenHash,
    });
    if (createError) {
      const message = createError.message ?? '';
      if (message.includes('DUPLICATE_REGISTRATION')) return json({ error: 'This email already has an active registration for this event.' }, 409);
      if (message.includes('EVENT_FULL')) return json({ error: 'This event has reached capacity.' }, 409);
      if (message.includes('EVENT_CLOSED')) return json({ error: 'Registration for this event is closed.' }, 409);
      if (message.includes('OTP_VERIFICATION_EXPIRED')) return json({ error: 'Email verification expired. Verify your email again.' }, 401);
      throw createError;
    }
    return json({ registration: Array.isArray(data) ? data[0] : data });
  } catch (error) {
    console.error('create-registration failed', error);
    return json({ error: 'Unable to create registration. Please retry or contact the organizers.' }, 500);
  }
});
