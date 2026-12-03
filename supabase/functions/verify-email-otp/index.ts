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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(code)) {
      return json({ error: 'Invalid email or verification code.' }, 400);
    }
    const { data: otp, error } = await db.from('email_otps').select('*').eq('email', email)
      .is('verified_at', null).gt('expires_at', new Date().toISOString())
      .lt('attempt_count', 5).order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (error) throw error;
    if (!otp) return json({ error: 'Code expired or unavailable. Request a new one.' }, 400);

    const candidate = await sha256(`${email}:${code}:${serviceKey}`);
    const isValid = candidate.length === otp.otp_hash.length &&
      [...candidate].reduce((diff, char, i) => diff | (char.charCodeAt(0) ^ otp.otp_hash.charCodeAt(i)), 0) === 0;
    if (!isValid) {
      await db.from('email_otps').update({ attempt_count: otp.attempt_count + 1 }).eq('id', otp.id);
      return json({ error: 'Incorrect verification code.' }, 400);
    }

    const verificationToken = crypto.randomUUID() + crypto.randomUUID();
    const verificationTokenHash = await sha256(`${email}:${verificationToken}:${serviceKey}`);
    const { error: updateError } = await db.from('email_otps').update({
      verified_at: new Date().toISOString(),
      verification_token_hash: verificationTokenHash,
      verification_token_expires_at: new Date(Date.now() + 15 * 60_000).toISOString(),
    })
      .eq('id', otp.id).is('verified_at', null);
    if (updateError) throw updateError;
    // This endpoint verifies registration email only. Participant Auth sessions
    // are issued by Supabase Auth OTP flow on /login, not by exposing admin keys.
    return json({ verified: true, email, verificationToken });
  } catch (error) {
    console.error('verify-email-otp failed', error);
    return json({ error: 'Unable to verify code.' }, 500);
  }
});
