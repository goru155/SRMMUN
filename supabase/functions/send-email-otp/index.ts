import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.0';
import { json, preflight, sha256 } from '../_shared/http.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const emailApiKey = Deno.env.get('RESEND_API_KEY');
const fromEmail = Deno.env.get('OTP_FROM_EMAIL');
const db = createClient(supabaseUrl, serviceKey);

function generateOtp(): string {
  // Rejection sampling avoids the modulo bias of randomNumber % 1,000,000.
  const upperBound = Math.floor(0x1_0000_0000 / 1_000_000) * 1_000_000;
  const random = new Uint32Array(1);
  do crypto.getRandomValues(random); while (random[0] >= upperBound);
  return String(random[0] % 1_000_000).padStart(6, '0');
}

Deno.serve(async (req) => {
  const options = preflight(req);
  if (options) return options;
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    if (!emailApiKey || !fromEmail) {
      return json({ error: 'Email verification is not configured yet. Please contact the organizers.' }, 503);
    }

    const body = await req.json();
    const email = String(body.email ?? '').trim().toLowerCase();
    const intent = body.intent === 'login' ? 'login' : 'registration';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Enter a valid email.' }, 400);

    // Participant login codes are sent only to users with a live registration.
    // Do not reveal whether an email is registered in the public response.
    if (intent === 'login') {
      const { data: registrations, error } = await db.from('registrations')
        .select('id,status,reservation_expires_at')
        .eq('email', email).in('status', ['PENDING', 'CONFIRMED']);
      if (error) throw error;
      const hasLiveRegistration = (registrations ?? []).some((row) =>
        row.status === 'CONFIRMED' || (!!row.reservation_expires_at && Date.parse(row.reservation_expires_at) > Date.now()));
      if (!hasLiveRegistration) return json({ success: true, expiresIn: 300 });
    }

    // A staff account cannot use a participant login/registration flow.
    const { data: staff, error: staffError } = await db.from('profiles').select('id').eq('email', email).maybeSingle();
    if (staffError) throw staffError;
    if (staff) return json({ success: true, expiresIn: 300 });

    const forwardedIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      ?? req.headers.get('cf-connecting-ip') ?? req.headers.get('x-real-ip') ?? 'unknown';
    const emailHash = await sha256(`${email}:${serviceKey}`);
    const ipHash = await sha256(`${forwardedIp}:${serviceKey}`);
    const { data: reservation, error: limitError } = await db.rpc('reserve_email_otp_send', {
      p_email_hash: emailHash,
      p_ip_hash: ipHash,
    });
    if (limitError) throw limitError;
    if (reservation === 'email_cooldown') return json({ error: 'Please wait 60 seconds before requesting another code.' }, 429);
    if (reservation === 'ip_limited') return json({ error: 'Too many code requests. Please try again in 15 minutes.' }, 429);

    const otp = generateOtp();
    const otpHash = await sha256(`${email}:${otp}:${serviceKey}`);
    const expiresAt = new Date(Date.now() + 5 * 60_000).toISOString();
    const { error: insertError } = await db.from('email_otps').insert({
      email,
      otp_hash: otpHash,
      expires_at: expiresAt,
      rate_limit_meta: { ip_hash: ipHash },
    });
    if (insertError) throw insertError;

    const mail = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${emailApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        subject: 'Your SRMMUN verification code',
        text: `Your 6-digit verification code is ${otp}. It expires in 5 minutes. If you did not request it, ignore this email.`,
      }),
    });
    if (!mail.ok) {
      console.error('OTP email provider returned an error', mail.status);
      return json({ error: 'The verification email could not be sent. Please try again later.' }, 502);
    }
    return json({ success: true, expiresAt, expiresIn: 300 });
  } catch (error) {
    console.error('send-email-otp failed', error);
    return json({ error: 'Unable to send verification code.' }, 500);
  }
});
