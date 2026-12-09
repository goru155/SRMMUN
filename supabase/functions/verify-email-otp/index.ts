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
    const code = String(body.code ?? '');
    const intent = body.intent === 'login' ? 'login' : 'registration';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(code)) {
      return json({ error: 'Enter a valid email and the 6-digit code.' }, 400);
    }

    if (intent === 'login') {
      const { data: registrations, error } = await db.from('registrations')
        .select('id,status,reservation_expires_at')
        .eq('email', email).in('status', ['PENDING', 'CONFIRMED']);
      if (error) throw error;
      const hasLiveRegistration = (registrations ?? []).some((row) =>
        row.status === 'CONFIRMED' || (!!row.reservation_expires_at && Date.parse(row.reservation_expires_at) > Date.now()));
      if (!hasLiveRegistration) return json({ error: 'Code expired or unavailable. Request a new one.' }, 400);
    }

    const { data: staff, error: staffError } = await db.from('profiles').select('id').eq('email', email).maybeSingle();
    if (staffError) throw staffError;
    if (staff) return json({ error: 'Code expired or unavailable. Request a new one.' }, 400);

    const candidateHash = await sha256(`${email}:${code}:${serviceKey}`);
    const verificationToken = `${crypto.randomUUID()}${crypto.randomUUID()}`;
    const verificationTokenHash = await sha256(`${email}:${verificationToken}:${serviceKey}`);
    const { data: result, error: verifyError } = await db.rpc('verify_email_otp_atomic', {
      p_email: email,
      p_candidate_hash: candidateHash,
      p_verification_token_hash: verificationTokenHash,
    });
    if (verifyError) throw verifyError;
    const outcome = Array.isArray(result) ? result[0] : result;
    if (!outcome?.verified) {
      return json({
        error: outcome?.attempts_remaining === 0
          ? 'No attempts remain. Request a new code.'
          : 'Incorrect code or code expired.',
        attemptsRemaining: outcome?.attempts_remaining ?? 0,
      }, 400);
    }

    // The custom OTP is the identity proof. Now create/find the Auth user and
    // mint a one-time Supabase Auth link without sending a second email. The
    // browser exchanges only this hash for its normal participant session.
    let { error: createUserError } = await db.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { account_type: 'participant' },
    });
    if (createUserError && !/already (registered|exists)|email_exists/i.test(createUserError.message)) {
      throw createUserError;
    }

    const { data: link, error: linkError } = await db.auth.admin.generateLink({ type: 'magiclink', email });
    if (linkError || !link?.properties?.hashed_token) throw linkError ?? new Error('Could not create participant session.');

    return json({
      verified: true,
      email,
      verificationToken,
      authTokenHash: link.properties.hashed_token,
      authTokenType: 'magiclink',
    });
  } catch (error) {
    console.error('verify-email-otp failed', error);
    return json({ error: 'Unable to verify code. Please request a fresh code and try again.' }, 500);
  }
});
