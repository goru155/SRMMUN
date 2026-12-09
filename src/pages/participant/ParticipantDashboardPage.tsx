import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  animate,
  EASE_EDITORIAL,
  prefersReducedMotion,
} from '@/animations/motion';
import { ParticipantPassCard } from '@/components/dashboard/ParticipantPassCard';
import {
  CodeSlots,
  type CodeSlotsStatus,
} from '@/components/registration/CodeSlots';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { OTP_POLICY } from '@/lib/constants';
import { isValidEmail } from '@/lib/validation';
import type { ParticipantRegistrationView } from '@/types';

const SAMPLE_REGISTRATION: ParticipantRegistrationView = {
  id: 'seed-reg-1',
  registrationCode: '[SRMMUN-2026-XXX]',
  status: 'CONFIRMED',
  fullName: '[Delegate Name]',
  email: 'delegate@institution.edu',
  phone: '+91 9XXXXXXXXX',
  institutionType: 'SRM',
  institutionName: 'SRMIST Delhi-NCR',
  srmRegistrationNumber: 'RA24****019',
  collegeIdUploaded: false,
  emailVerifiedAt: '2026-12-06T09:00:00.000Z',
  amountPaise: 0,
  createdAt: '2026-12-06T08:55:00.000Z',
  event: {
    id: 'unsc',
    title: 'United Nations Security Council (UNSC)',
    slug: 'unsc',
  },
  payment: {
    razorpayOrderId: 'order_sim_placeholder',
    status: 'CAPTURED',
    amountPaise: 0,
    currency: 'INR',
  },
  pass: {
    qrToken: 'SRMMUN-PASS-8F3A9C',
    checkedIn: false,
    checkedInAt: null,
  },
};

export function ParticipantDashboardPage() {
  useDocumentTitle('Delegate Dashboard');
  const location = useLocation();
  const state = location.state as { previewEmail?: string } | null;

  const loginPanelRef = useRef<HTMLElement | null>(null);
  const reqBoxRef = useRef<HTMLDivElement | null>(null);

  const [showOtpLoginPanel, setShowOtpLoginPanel] = useState(false);
  const [loginEmail, setLoginEmail] = useState(state?.previewEmail ?? '');
  const [loginOtpSent, setLoginOtpSent] = useState(false);
  const [loginDigits, setLoginDigits] = useState<string[]>(() =>
    Array.from({ length: OTP_POLICY.length }, () => ''),
  );
  const [loginOtpStatus, setLoginOtpStatus] =
    useState<CodeSlotsStatus>('idle');
  const [loginOtpError, setLoginOtpError] = useState<string | null>(null);

  const [showRequestBox, setShowRequestBox] = useState(false);
  const [requestEmail, setRequestEmail] = useState(state?.previewEmail ?? '');
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestSent, setRequestSent] = useState(false);

  useEffect(() => {
    if (!showOtpLoginPanel) {
      setLoginOtpSent(false);
      setLoginOtpStatus('idle');
      setLoginOtpError(null);
      setLoginDigits(Array.from({ length: OTP_POLICY.length }, () => ''));
      return;
    }
    if (!loginPanelRef.current || prefersReducedMotion()) {
      return;
    }
    const anim = animate(loginPanelRef.current, {
      opacity: [0, 1],
      translateY: [-10, 0],
      duration: 280,
      ease: EASE_EDITORIAL,
    });
    return () => {
      anim.revert();
    };
  }, [showOtpLoginPanel]);

  useEffect(() => {
    if (!showRequestBox || !reqBoxRef.current || prefersReducedMotion()) return;
    const anim = animate(reqBoxRef.current, {
      opacity: [0, 1],
      translateY: [-6, 0],
      duration: 240,
      ease: EASE_EDITORIAL,
    });
    return () => {
      anim.revert();
    };
  }, [showRequestBox]);

  const handleSendLoginOtp = () => {
    setLoginOtpError(null);
    if (!isValidEmail(loginEmail)) {
      setLoginOtpStatus('error');
      setLoginOtpError('Please enter your registered delegate email.');
      return;
    }
    setLoginDigits(Array.from({ length: OTP_POLICY.length }, () => ''));
    setLoginOtpStatus('idle');
    setLoginOtpSent(true);
  };

  const handleVerifyLoginOtp = () => {
    if (loginOtpStatus === 'verifying') return;
    if (loginDigits.join('').length < OTP_POLICY.length) {
      setLoginOtpStatus('error');
      setLoginOtpError('Please enter the full 6-digit login code.');
      return;
    }
    setLoginOtpError(null);
    setLoginOtpStatus('success');
    setLoginDigits(Array.from({ length: OTP_POLICY.length }, () => ''));
    setShowOtpLoginPanel(false);
  };

  const handleRequestIdCard = () => {
    setRequestError(null);
    if (!isValidEmail(requestEmail)) {
      setRequestError('Please enter your registered delegate email.');
      return;
    }
    setRequestSent(true);
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Optional Passwordless OTP Login Drawer (/login) */}
      {showOtpLoginPanel ? (
        <section
          ref={loginPanelRef}
          className="mx-auto flex w-full max-w-xl flex-col gap-gutter-md rounded-sm border border-antique-gold bg-pure-white p-gutter-xl"
        >
          <span className="font-label text-label-md uppercase text-navy-70">
            Passwordless Participant Login (/login)
          </span>
          <h2 className="font-headline text-headline-lg text-midnight-navy">
            Sign In with Email OTP
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            No password required. Enter your registered email to receive a
            6-digit login code.
          </p>
          <input
            type="email"
            value={loginEmail}
            onChange={(e) => setLoginEmail(e.target.value)}
            placeholder="delegate@institution.edu"
            className="w-full rounded-sm border border-light-outline-variant px-gutter-md py-3 text-body-md"
          />
          {loginOtpSent ? (
            <div className="flex flex-col gap-gutter-sm border-t border-border-hairline pt-gutter-sm">
              <span className="font-label text-label-sm uppercase text-navy-70">
                Enter 6-Digit Login Code
              </span>
              <CodeSlots
                digits={loginDigits}
                onChange={(nextDigits) => {
                  setLoginDigits(nextDigits);
                  if (loginOtpStatus === 'error') {
                    setLoginOtpStatus('idle');
                    setLoginOtpError(null);
                  }
                }}
                status={loginOtpStatus}
                statusMessage={loginOtpError}
                autoFocus
                compact
              />
            </div>
          ) : loginOtpError ? (
            <span className="font-body text-label-sm text-error" role="alert">
              {loginOtpError}
            </span>
          ) : null}
          <div className="flex flex-wrap items-center gap-gutter-sm">
            {!loginOtpSent ? (
              <button
                type="button"
                onClick={handleSendLoginOtp}
                className="rounded-sm bg-antique-gold px-gutter-lg py-3 font-label text-label-lg uppercase text-midnight-navy hover:bg-gold-tint"
              >
                Send Login OTP
              </button>
            ) : (
              <button
                type="button"
                onClick={handleVerifyLoginOtp}
                className="rounded-sm bg-antique-gold px-gutter-lg py-3 font-label text-label-lg uppercase text-midnight-navy hover:bg-gold-tint"
              >
                Verify &amp; Switch Account
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowOtpLoginPanel(false)}
              className="rounded-sm bg-midnight-navy px-gutter-lg py-3 font-label text-label-lg uppercase text-pure-white hover:bg-navy-80"
            >
              Return to Authenticated Dashboard
            </button>
          </div>
        </section>
      ) : null}

      {/* CENTERPIECE: Official SRMMUN Dynamic Delegate ID Card */}
      <section className="grid grid-cols-12 items-start gap-gutter-xl">
        <div className="col-span-12 flex flex-col gap-gutter-md lg:col-span-5">
          <span className="font-label text-label-md uppercase text-navy-70">
            01 / Official Credentials
          </span>
          <h1 className="font-headline text-display-md text-midnight-navy">
            Welcome, {SAMPLE_REGISTRATION.fullName}.
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Your registration, settlement record, council schedule, and opaque
            QR entry pass are all housed inside your dynamic credential card.
            Select any tab on the card to inspect details.
          </p>

          <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
            <span className="rounded-sm bg-success px-3 py-1 font-label text-label-sm uppercase text-on-success">
              Email Verified
            </span>
            <span className="rounded-sm bg-success px-3 py-1 font-label text-label-sm uppercase text-on-success">
              Payment Captured
            </span>
            <span className="rounded-sm bg-ice-blue px-3 py-1 font-label text-label-sm uppercase text-midnight-navy">
              Check-In: Pending
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={() => setShowOtpLoginPanel((prev) => !prev)}
              className="rounded-sm border border-antique-gold/60 bg-midnight-navy px-gutter-md py-2 font-label text-label-sm uppercase text-antique-gold transition-colors hover:bg-navy-80"
            >
              {showOtpLoginPanel ? 'Close /login OTP' : 'Switch Account (/login OTP)'}
            </button>
            <Link
              to="/login"
              className="font-label text-label-sm uppercase text-navy-70 underline hover:text-midnight-navy"
            >
              Open Full /login Page →
            </Link>
          </div>

          {/* Ask for ID Card if missing */}
          <div className="mt-gutter-xs flex flex-col gap-gutter-sm border-t border-border-hairline pt-gutter-md">
            <button
              type="button"
              onClick={() => {
                setShowRequestBox((prev) => !prev);
                setRequestSent(false);
                setRequestError(null);
              }}
              className="inline-flex items-center gap-2 self-start border-b border-antique-gold pb-0.5 font-label text-label-md uppercase text-midnight-navy hover:text-navy-70"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                badge
              </span>
              <span>Don&apos;t have your ID card? Ask for it</span>
            </button>

            {showRequestBox ? (
              <div
                ref={reqBoxRef}
                className="flex flex-col gap-gutter-sm rounded-sm border border-antique-gold bg-pure-white p-gutter-md"
              >
                <span className="font-label text-label-sm uppercase text-navy-70">
                  Request / Re-Issue Delegate ID Card
                </span>
                <input
                  type="email"
                  value={requestEmail}
                  onChange={(e) => {
                    setRequestEmail(e.target.value);
                    setRequestSent(false);
                    setRequestError(null);
                  }}
                  placeholder="Registered delegate email"
                  className="w-full rounded-sm border border-light-outline-variant px-3 py-2 text-body-md"
                />
                {requestError ? (
                  <span className="font-body text-label-sm text-error" role="alert">
                    {requestError}
                  </span>
                ) : null}
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={handleRequestIdCard}
                    className="rounded-sm bg-midnight-navy px-gutter-md py-2 font-label text-label-sm uppercase text-pure-white hover:bg-navy-80"
                  >
                    Request ID Card
                  </button>
                  {requestSent ? (
                    <span className="font-body text-label-sm text-success">
                      Request logged — pass dispatch queued to your verified
                      email.
                    </span>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Visual Centrepiece: Vertical Lanyard-Style Dynamic Participant Pass */}
        <div className="col-span-12 flex justify-center lg:col-span-7">
          <ParticipantPassCard registration={SAMPLE_REGISTRATION} />
        </div>
      </section>
    </div>
  );
}
