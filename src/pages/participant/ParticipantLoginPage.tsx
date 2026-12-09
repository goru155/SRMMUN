import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { animate, EASE_EDITORIAL, prefersReducedMotion } from '@/animations/motion';
import { OtpInputGroup } from '@/components/registration/OtpInputGroup';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { OTP_POLICY } from '@/lib/constants';
import { isValidEmail } from '@/lib/validation';
import { requireSupabase } from '@/services/supabase';
import { sendEmailOtp, verifyEmailOtp } from '@/services/registration';

export function ParticipantLoginPage() {
  useDocumentTitle('Participant OTP Login');
  const navigate = useNavigate();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [email, setEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(Array(OTP_POLICY.length).fill(''));
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !cardRef.current) return;
    const anim = animate(cardRef.current, { opacity: [0, 1], translateY: [14, 0], duration: 360, ease: EASE_EDITORIAL });
    return () => {
      anim.revert();
    };
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleSendOtp = async () => {
    setError(null);
    setMessage(null);
    if (!isValidEmail(email)) return setError('Please enter a valid registered email address.');
    setBusy(true);
    try {
      // The server sends a code only when this email has an active registration.
      // Its response is intentionally generic to avoid exposing account existence.
      await sendEmailOtp(email, 'login');
      setOtpSent(true);
      setOtpDigits(Array(OTP_POLICY.length).fill(''));
      setCooldown(OTP_POLICY.resendCooldownSeconds);
      setMessage('If this email has an active delegate registration, a code has been sent.');
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : 'Unable to send a login code.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async () => {
    setError(null);
    setMessage(null);
    const code = otpDigits.join('');
    if (code.length !== OTP_POLICY.length) return setError('Please enter the full 6-digit login code.');
    setBusy(true);
    try {
      const verified = await verifyEmailOtp(email, code, 'login');
      const { error: sessionError } = await requireSupabase().auth.verifyOtp({
        token_hash: verified.authTokenHash,
        type: 'magiclink',
      });
      if (sessionError) throw sessionError;
      navigate('/dashboard', { replace: true });
    } catch (verifyError) {
      setError(verifyError instanceof Error ? verifyError.message : 'Unable to verify the login code.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1360px] px-gutter-md py-section lg:px-gutter-lg">
      <div ref={cardRef} className="mx-auto flex w-full max-w-xl flex-col gap-gutter-md rounded-sm border border-antique-gold bg-pure-white p-gutter-xl">
        <span className="font-label text-label-md uppercase text-navy-70">Participant Dashboard Access</span>
        <h1 className="font-headline text-headline-lg text-midnight-navy">Sign In with Email OTP</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          We send a one-time code to the email attached to your active registration. Staff accounts use the separate staff sign-in page.
        </p>
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-midnight-navy">Registered Email Address *</span>
          <input
            type="email" autoComplete="email" value={email}
            onChange={(event) => { setEmail(event.target.value); setError(null); setMessage(null); }}
            placeholder="delegate@institution.edu"
            className="w-full rounded-sm border border-light-outline-variant bg-pure-white px-gutter-md py-3 text-body-md text-midnight-navy"
          />
        </label>
        {otpSent ? (
          <div className="flex flex-col gap-gutter-sm border-t border-border-hairline pt-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-label text-label-sm uppercase text-navy-70">Enter 6-digit login code</span>
              <button type="button" disabled={cooldown > 0 || busy} onClick={handleSendOtp} className="font-label text-label-sm uppercase text-midnight-navy underline disabled:opacity-50">
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
              </button>
            </div>
            <OtpInputGroup digits={otpDigits} onChange={setOtpDigits} compact />
          </div>
        ) : null}
        {message ? <p role="status" className="rounded-sm border border-antique-gold bg-light-surface p-gutter-md font-body text-body-md text-midnight-navy">{message}</p> : null}
        {error ? <p role="alert" className="rounded-sm border border-error bg-error/10 p-gutter-md font-body text-body-md text-error">{error}</p> : null}
        <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
          {!otpSent ? (
            <button type="button" disabled={busy} onClick={handleSendOtp} className="rounded-sm bg-antique-gold px-gutter-lg py-3 font-label text-label-lg uppercase text-midnight-navy transition-colors hover:bg-gold-tint disabled:opacity-50">
              {busy ? 'Sending…' : 'Send Login OTP'}
            </button>
          ) : (
            <button type="button" disabled={busy} onClick={handleVerify} className="rounded-sm bg-antique-gold px-gutter-lg py-3 font-label text-label-lg uppercase text-midnight-navy transition-colors hover:bg-gold-tint disabled:opacity-50">
              {busy ? 'Verifying…' : 'Verify & Open Dashboard'}
            </button>
          )}
        </div>
        <p className="border-t border-border-hairline pt-gutter-md font-body text-label-sm text-slate-accessible">
          Haven&apos;t registered yet? <Link to="/register" className="text-midnight-navy underline">Begin Delegate Application →</Link>
        </p>
      </div>
    </section>
  );
}
