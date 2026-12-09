import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.0';
import { json, preflight, sha256 } from '../_shared/http.ts';

const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const db = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey);

Deno.serve(async (req) => {
  const options = preflight(req);
  if (options) return options;
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const body = await req.json();
    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const subject = String(body.subject ?? '').trim();
    const message = String(body.message ?? '').trim();
    const enquiryType = String(body.enquiry_type ?? 'GENERAL').trim().slice(0, 80);
    // Quietly accept bot submissions without saving them or notifying staff.
    if (String(body.website ?? '').trim()) return json({ success: true, enquiryId: '', emailNotified: false });
    if (name.length < 2 || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || subject.length < 2 || subject.length > 120 || message.length < 10 || message.length > 5000) {
      return json({ error: 'Check the name, email, subject, and message length.' }, 400);
    }

    // Rate-limit on the server by keyed email/IP hashes; never store raw IPs.
    const sourceIp = req.headers.get('cf-connecting-ip')
      ?? req.headers.get('x-real-ip')
      ?? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      ?? 'unknown';
    const [emailHash, ipHash] = await Promise.all([
      sha256(`${email}:${serviceKey}`),
      sha256(`${sourceIp}:${serviceKey}`),
    ]);
    const { data: limit, error: limitError } = await db.rpc('reserve_contact_enquiry', {
      p_email_hash: emailHash,
      p_ip_hash: ipHash,
    });
    if (limitError) throw limitError;
    if (limit === 'email_limited' || limit === 'ip_limited') {
      return json({ error: 'Too many enquiries were sent recently. Please try again in 15 minutes.' }, 429);
    }

    const { data, error } = await db.from('contact_enquiries').insert({
      name, email, subject, message, enquiry_type: enquiryType, status: 'NEW',
    }).select('id').single();
    if (error) throw error;

    // The enquiry is saved even before the organizers configure a notification sender.
    // Resend notifications are sent only when all three secrets are present.
    const apiKey = Deno.env.get('RESEND_API_KEY');
    const fromEmail = Deno.env.get('OTP_FROM_EMAIL');
    const destination = Deno.env.get('ENQUIRY_TO_EMAIL');
    let emailNotified = false;
    if (apiKey && fromEmail && destination) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: fromEmail,
          to: [destination],
          reply_to: email,
          subject: `SRMMUN enquiry: ${subject}`,
          text: `From: ${name} <${email}>\nCategory: ${enquiryType}\n\n${message}`,
        }),
      });
      emailNotified = response.ok;
      if (!response.ok) console.error('Enquiry email could not be sent', response.status);
    }
    return json({ success: true, enquiryId: data.id, emailNotified });
  } catch (error) {
    console.error('submit-contact-enquiry failed', error);
    return json({ error: 'Unable to save the enquiry. Please try again later.' }, 500);
  }
});
