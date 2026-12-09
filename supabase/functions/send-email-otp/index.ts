import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.0';
import { corsHeaders, json, preflight, sha256 } from '../_shared/http.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const emailApiKey = Deno.env.get('RESEND_API_KEY')!;
const fromEmail = Deno.env.get('OTP_FROM_EMAIL')!;
const db = createClient(supabaseUrl, serviceKey);

Deno.serve(async (req) => {
  const options = preflight(req);
  if (options) return options;
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const body = await req.json();
    const email = String(body.email ?? '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Enter a valid email.' }, 400);

    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
    const { data: recent, error: readError } = await db.from('email_otps')
      .select('id,created_at').eq('email', email).order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (readError) throw readError;
    if (recent && Date.now() - Date.parse(recent.created_at) < 60_000) {
      return json({ error: 'Please wait before requesting another code.' }, 429);
    }
    // Lightweight IP/email throttle. Production should move this to a dedicated
    // atomic rate-limit table/function to prevent concurrent request races.
    // Until an atomic per-IP limiter migration is installed, don't pretend this
    // JSON metadata lookup is a concurrency-safe rate limit. Email cooldown
    // above is enforced; IP throttling must be finalized before public launch.

    const otp = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
    const otpHash = await sha256(`${email}:${otp}:${serviceKey}`);
    const expiresAt = new Date(Date.now() + 5 * 60_000).toISOString();
    const { error: insertError } = await db.from('email_otps').insert({
      email, otp_hash: otpHash, expires_at: expiresAt, rate_limit_meta: { ip },
    });
    if (insertError) throw insertError;

    const mail = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${emailApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: fromEmail, to: [email], subject: 'Your cultural fest verification code',
        text: `Your verification code is ${otp}. It expires in 5 minutes.` }),
    });
    if (!mail.ok) throw new Error('Email provider rejected the message.');
    return json({ success: true, expiresAt });
  } catch (error) {
    console.error('send-email-otp failed', error);
    return json({ error: 'Unable to send verification code.' }, 500);
  }
});
