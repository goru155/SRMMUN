import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  animate,
  EASE_EDITORIAL,
  prefersReducedMotion,
} from '@/animations/motion';
import {
  CodeSlots,
  type CodeSlotsStatus,
} from '@/components/registration/CodeSlots';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { OTP_POLICY } from '@/lib/constants';
import { isValidEmail } from '@/lib/validation';

export function ParticipantLoginPage() {
  useDocumentTitle('Participant OTP Login');
  const navigate = useNavigate();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const otpStepRef = useRef<HTMLDivElement | null>(null);

  const [email, setEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(() =>
    Array.from({ length: OTP_POLICY.length }, () => ''),
  );
  const [otpStatus, setOtpStatus] = useState<CodeSlotsStatus>('idle');
  const [expirySeconds, setExpirySeconds] = useState<number>(
    OTP_POLICY.expirySeconds,
  );
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const verifyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !cardRef.current) return;
    const anim = animate(cardRef.current, {
      opacity: [0, 1],
      translateY: [14, 0],
      duration: 360,
      ease: EASE_EDITORIAL,
    });
    return () => {
      anim.revert();
    };
  }, []);

  useEffect(() => {
    if (!otpSent || !otpStepRef.current || prefersReducedMotion()) return;
    const anim = animate(otpStepRef.current, {
      opacity: [0, 1],
      translateY: [8, 0],
      duration: 260,
      ease: EASE_EDITORIAL,
    });
    return () => {
      anim.revert();
    };
  }, [otpSent]);

  useEffect(() => {
    if (!otpSent) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
      setExpirySeconds((prev) => {
        if (prev <= 1) {
          setOtpStatus((curr) => (curr === 'success' ? curr : 'expired'));
          setError('Your login code has expired. Please request a fresh OTP.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpSent]);

  useEffect(() => {
    return () => {
      if (verifyTimerRef.current !== null) {
        window.clearTimeout(verifyTimerRef.current);
      }
    };
  }, []);

  const handleSendOtp = () => {
    setError(null);
    if (!isValidEmail(email)) {
      setError('Please enter your registered delegate email address.');
      return;
    }
    setOtpDigits(Array.from({ length: OTP_POLICY.length }, () => ''));
    setOtpStatus('idle');
    setExpirySeconds(OTP_POLICY.expirySeconds);
    setOtpSent(true);
    setCooldown(OTP_POLICY.resendCooldownSeconds);
  };

  const handleVerifyAndContinue = () => {
    if (otpStatus === 'verifying' || otpStatus === 'success') return;
    setError(null);
    if (expirySeconds <= 0 || otpStatus === 'expired') {
      setOtpStatus('expired');
      setError('Login OTP expired. Please resend a fresh 6-digit code.');
      return;
    }
    if (otpDigits.join('').length < OTP_POLICY.length) {
      setOtpStatus('error');
      setError('Please enter the full 6-digit login code.');
      return;
    }

    setOtpStatus('verifying');
    // Milestone 4 will verify OTP server-side via Supabase Auth / Edge Function.
    verifyTimerRef.current = window.setTimeout(() => {
      verifyTimerRef.current = null;
      setOtpStatus('success');
      setOtpDigits(Array.from({ length: OTP_POLICY.length }, () => ''));
      navigate('/dashboard', {
        state: { previewEmail: email.trim() },
      });
    }, 320);
  };

  return (
    <section className="mx-auto max-w-[1360px] px-gutter-md py-section lg:px-gutter-lg">
      <div
        ref={cardRef}
        className="mx-auto flex w-full max-w-xl flex-col gap-gutter-md rounded-sm border border-antique-gold bg-pure-white p-gutter-xl"
      >
        <span className="font-label text-label-md uppercase text-navy-70">
          Passwordless Participant Login (/login)
        </span>
        <h1 className="font-headline text-headline-lg text-midnight-navy">
          Sign In with Email OTP
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          No password required. Enter your registered email to receive a 6-digit
          one-time login code and open your Delegate Dashboard.
        </p>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-midnight-navy">
            Registered Email Address *
          </span>
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            placeholder="delegate@institution.edu"
            className="w-full rounded-sm border border-light-outline-variant bg-pure-white px-gutter-md py-3 text-body-md text-midnight-navy"
          />
        </label>

        {otpSent ? (
          <div
            ref={otpStepRef}
            className="flex flex-col gap-gutter-sm border-t border-border-hairline pt-gutter-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-label text-label-sm tabular-nums uppercase text-navy-70">
                Enter 6-Digit Login Code • Expires in{' '}
                {String(Math.floor(expirySeconds / 60)).padStart(2, '0')}:
                {String(expirySeconds % 60).padStart(2, '0')}
              </span>
              <button
                type="button"
                disabled={cooldown > 0 || otpStatus === 'verifying'}
                onClick={handleSendOtp}
                className={`font-label text-label-sm uppercase text-midnight-navy underline ${
                  cooldown > 0 || otpStatus === 'verifying'
                    ? 'cursor-not-allowed opacity-50'
                    : ''
                }`}
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
              </button>
            </div>
            <CodeSlots
              digits={otpDigits}
              onChange={(nextDigits) => {
                setOtpDigits(nextDigits);
                if (otpStatus === 'error') {
                  setOtpStatus('idle');
                  setError(null);
                }
              }}
              status={otpStatus}
              autoFocus
              compact
              onResendRequest={handleSendOtp}
              resendCooldownSeconds={cooldown}
            />
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="rounded-sm border border-error bg-error/10 p-gutter-md font-body text-body-md text-error"
          >
            {error}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
          {!otpSent ? (
            <button
              type="button"
              onClick={handleSendOtp}
              className="rounded-sm bg-antique-gold px-gutter-lg py-3 font-label text-label-lg uppercase text-midnight-navy transition-colors hover:bg-gold-tint"
            >
              Send Login OTP
            </button>
          ) : (
            <button
              type="button"
              disabled={otpStatus === 'verifying' || otpStatus === 'expired'}
              onClick={handleVerifyAndContinue}
              className="rounded-sm bg-antique-gold px-gutter-lg py-3 font-label text-label-lg uppercase text-midnight-navy transition-colors hover:bg-gold-tint disabled:opacity-55"
            >
              {otpStatus === 'verifying'
                ? 'Verifying OTP…'
                : 'Verify & Open Dashboard'}
            </button>
          )}
          <Link
            to="/dashboard"
            className="rounded-sm bg-midnight-navy px-gutter-lg py-3 font-label text-label-lg uppercase text-pure-white transition-colors hover:bg-navy-80"
          >
            Preview Dashboard
          </Link>
        </div>

        <p className="border-t border-border-hairline pt-gutter-md font-body text-label-sm text-slate-accessible">
          Haven&apos;t registered yet?{' '}
          <Link to="/register" className="text-midnight-navy underline">
            Begin Delegate Application →
          </Link>
        </p>
      </div>
    </section>
  );
}
