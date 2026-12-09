import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  animate,
  EASE_EDITORIAL,
  prefersReducedMotion,
  stagger,
} from '@/animations/motion';
import {
  CodeSlots,
  type CodeSlotsStatus,
} from '@/components/registration/CodeSlots';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { COLLEGE_ID_UPLOAD_POLICY, OTP_POLICY } from '@/lib/constants';
import { formatPaiseToINR } from '@/lib/format';
import {
  isValidEmail,
  SRM_REG_NO_RULE,
  validateSrmRegistrationNumber,
} from '@/lib/validation';
import { SEED_COMMITTEES } from '@/services/seedData';
import type { InstitutionType } from '@/types';

const SRM_CAMPUSES = [
  'SRMIST Delhi-NCR (Modinagar) — [Pending Confirmation]',
  'SRMIST Kattankulathur — [Pending Confirmation]',
  'SRMIST Ramapuram / Vadapalani — [Pending Confirmation]',
] as const;

const STEPS = [
  { num: 1, label: 'Institution & Details' },
  { num: 2, label: 'Email OTP Gate' },
  { num: 3, label: 'Pending Review' },
  { num: 4, label: 'Razorpay Checkout' },
  { num: 5, label: 'QR Pass Confirmation' },
] as const;

function maskEmail(email: string): string {
  const [local, domain] = email.trim().split('@');
  if (!local || !domain) return 'd***@institution.edu';
  return `${local[0]}***@${domain}`;
}

export function RegisterPage() {
  useDocumentTitle('Delegate Application — Registration');
  const [searchParams] = useSearchParams();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const branchRef = useRef<HTMLDivElement | null>(null);
  const uploadBarRef = useRef<HTMLDivElement | null>(null);
  const errRef = useRef<HTMLDivElement | null>(null);

  const preselectedSlug = searchParams.get('committee');
  const defaultCommittee =
    SEED_COMMITTEES.find(
      (c) => c.slug === preselectedSlug || c.id === preselectedSlug,
    ) ?? SEED_COMMITTEES[0];

  const [stage, setStage] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [committeeId, setCommitteeId] = useState(defaultCommittee.id);
  const [portfolioPref, setPortfolioPref] = useState('');
  const [institutionType, setInstitutionType] = useState<InstitutionType>('SRM');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [deptYear, setDeptYear] = useState('');

  // SRM fields
  const [srmCampus, setSrmCampus] = useState<string>(SRM_CAMPUSES[0]);
  const [srmRegNo, setSrmRegNo] = useState('');

  // NON_SRM fields
  const [nonSrmCollege, setNonSrmCollege] = useState('');
  const [collegeIdFile, setCollegeIdFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [consentChecked, setConsentChecked] = useState(true);
  const [stage1Error, setStage1Error] = useState<string | null>(null);

  // Stage 2 OTP state
  const [otpDigits, setOtpDigits] = useState<string[]>(() =>
    Array.from({ length: OTP_POLICY.length }, () => ''),
  );
  const [otpStatus, setOtpStatus] = useState<CodeSlotsStatus>('idle');
  const [expirySeconds, setExpirySeconds] = useState<number>(
    OTP_POLICY.expirySeconds,
  );
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(
    OTP_POLICY.resendCooldownSeconds,
  );
  const [otpAttempts, setOtpAttempts] = useState(0);
  const [otpFeedback, setOtpFeedback] = useState<{
    tone: 'info' | 'error' | 'success';
    message: string;
  } | null>(null);
  const verifyTimerRef = useRef<number | null>(null);

  // Stage 4 Payment simulation state
  const [paymentFeedback, setPaymentFeedback] = useState<{
    tone: 'error' | 'success';
    message: string;
  } | null>(null);

  const selectedCommittee =
    SEED_COMMITTEES.find((c) => c.id === committeeId) ?? SEED_COMMITTEES[0];

  const srmValidation = validateSrmRegistrationNumber(srmRegNo);

  useEffect(() => {
    if (prefersReducedMotion() || !rootRef.current) return;
    const targets = rootRef.current.querySelectorAll('aside > div, .reg-stage');
    if (targets.length === 0) return;
    const anim = animate(targets, {
      opacity: [0, 1],
      translateY: [16, 0],
      duration: 460,
      delay: stagger(80),
      ease: EASE_EDITORIAL,
    });
    return () => {
      anim.revert();
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion() || !stageRef.current) return;
    const anim = animate(stageRef.current, {
      opacity: [0, 1],
      translateY: [14, 0],
      duration: 360,
      ease: EASE_EDITORIAL,
    });
    return () => {
      anim.revert();
    };
  }, [stage]);

  useEffect(() => {
    if (prefersReducedMotion() || !branchRef.current) return;
    const anim = animate(branchRef.current, {
      opacity: [0, 1],
      translateY: [10, 0],
      duration: 280,
      ease: EASE_EDITORIAL,
    });
    return () => {
      anim.revert();
    };
  }, [institutionType]);

  // Resend cooldown + expiry timers when on Stage 2; clear sensitive OTP on leave/unmount
  useEffect(() => {
    if (stage !== 2) {
      setOtpDigits(Array.from({ length: OTP_POLICY.length }, () => ''));
      setOtpStatus('idle');
      if (verifyTimerRef.current !== null) {
        window.clearTimeout(verifyTimerRef.current);
        verifyTimerRef.current = null;
      }
      return;
    }

    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
      setExpirySeconds((prev) => {
        if (prev <= 1) {
          setOtpStatus((curr) => (curr === 'success' ? curr : 'expired'));
          setOtpFeedback({
            tone: 'error',
            message: 'Your 6-digit verification code has expired. Request a new code.',
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(timer);
      if (verifyTimerRef.current !== null) {
        window.clearTimeout(verifyTimerRef.current);
        verifyTimerRef.current = null;
      }
    };
  }, [stage]);

  const goToStage = (nextStage: 1 | 2 | 3 | 4 | 5) => {
    setStage(nextStage);
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  const triggerErrorShake = () => {
    if (!prefersReducedMotion() && errRef.current) {
      animate(errRef.current, {
        translateX: [-6, 6, -4, 4, 0],
        duration: 300,
        ease: EASE_EDITORIAL,
      });
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setCollegeIdFile(null);
      setUploadProgress(0);
      return;
    }

    const validMime = (
      COLLEGE_ID_UPLOAD_POLICY.acceptedMimeTypes as readonly string[]
    ).includes(file.type);
    if (!validMime) {
      setUploadError('Please upload a JPG, JPEG, or PNG image file.');
      setCollegeIdFile(null);
      setUploadProgress(0);
      return;
    }

    if (file.size > COLLEGE_ID_UPLOAD_POLICY.maxSizeBytes) {
      setUploadError('File exceeds the maximum 5 MB limit.');
      setCollegeIdFile(null);
      setUploadProgress(0);
      return;
    }

    setCollegeIdFile(file);
    setUploadProgress(100);
    if (!prefersReducedMotion() && uploadBarRef.current) {
      uploadBarRef.current.style.width = '0%';
      animate(uploadBarRef.current, {
        width: '100%',
        duration: 550,
        ease: EASE_EDITORIAL,
      });
    }
  };

  const handleSendOtp = () => {
    setStage1Error(null);

    if (!fullName.trim()) {
      setStage1Error('Please enter your full legal name.');
      triggerErrorShake();
      return;
    }
    if (!isValidEmail(email)) {
      setStage1Error('Please enter a valid email address for OTP verification.');
      triggerErrorShake();
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setStage1Error('Please enter a valid 10-digit phone number.');
      triggerErrorShake();
      return;
    }
    if (institutionType === 'SRM' && !srmValidation.valid) {
      setStage1Error(
        srmValidation.error ??
          'Please enter a valid SRM Registration Number before requesting OTP.',
      );
      triggerErrorShake();
      return;
    }
    if (institutionType === 'NON_SRM') {
      if (!nonSrmCollege.trim()) {
        setStage1Error('Please enter your college or institution name.');
        triggerErrorShake();
        return;
      }
      if (!collegeIdFile) {
        setStage1Error(
          'College ID upload is mandatory for non-SRM delegates (private bucket).',
        );
        triggerErrorShake();
        return;
      }
    }
    if (!consentChecked) {
      setStage1Error(
        'Please accept the SRMMUN Rules of Procedure and verification terms.',
      );
      triggerErrorShake();
      return;
    }

    setOtpDigits(Array.from({ length: OTP_POLICY.length }, () => ''));
    setOtpStatus('idle');
    setOtpAttempts(0);
    setOtpFeedback(null);
    setExpirySeconds(OTP_POLICY.expirySeconds);
    setCooldownSeconds(OTP_POLICY.resendCooldownSeconds);
    goToStage(2);
  };

  const handleResendOtp = () => {
    if (cooldownSeconds > 0 || otpStatus === 'verifying') return;
    setOtpDigits(Array.from({ length: OTP_POLICY.length }, () => ''));
    setOtpStatus('idle');
    setExpirySeconds(OTP_POLICY.expirySeconds);
    setCooldownSeconds(OTP_POLICY.resendCooldownSeconds);
    setOtpAttempts(0);
    setOtpFeedback({
      tone: 'info',
      message: 'A fresh 6-digit verification code has been dispatched to your email.',
    });
  };

  const handleVerifyOtp = () => {
    if (otpStatus === 'verifying' || otpStatus === 'success') return;
    if (expirySeconds <= 0 || otpStatus === 'expired') {
      setOtpStatus('expired');
      setOtpFeedback({
        tone: 'error',
        message: 'Verification code expired. Please resend a fresh 6-digit code.',
      });
      return;
    }
    if (otpAttempts >= OTP_POLICY.maxAttempts) {
      setOtpStatus('error');
      setOtpFeedback({
        tone: 'error',
        message: 'Maximum OTP attempts exceeded. Request a fresh verification code.',
      });
      return;
    }

    const code = otpDigits.join('');
    if (code.length < OTP_POLICY.length) {
      const nextAttempts = otpAttempts + 1;
      setOtpAttempts(nextAttempts);
      setOtpStatus('error');
      setOtpFeedback({
        tone: 'error',
        message: `Enter all 6 digits (${Math.max(
          0,
          OTP_POLICY.maxAttempts - nextAttempts,
        )} attempts remaining).`,
      });
      return;
    }

    setOtpStatus('verifying');
    setOtpFeedback({
      tone: 'info',
      message: 'Verifying code with the server...',
    });

    verifyTimerRef.current = window.setTimeout(() => {
      verifyTimerRef.current = null;
      setOtpStatus('success');
      setOtpFeedback({
        tone: 'success',
        message: 'Email verified server-side. Creating PENDING registration...',
      });
      setOtpDigits(Array.from({ length: OTP_POLICY.length }, () => ''));
      goToStage(3);
    }, 320);
  };

  const handleSimulateSuccess = () => {
    setPaymentFeedback({
      tone: 'success',
      message:
        'Payment captured & webhook confirmed idempotently. Issuing opaque QR pass...',
    });
    goToStage(5);
  };

  const handleSimulateFail = () => {
    setPaymentFeedback({
      tone: 'error',
      message:
        'Checkout failed or abandoned. Registration remains PENDING — you may safely retry without duplicate charges.',
    });
  };

  const feeDisplay =
    selectedCommittee.feePaise !== null
      ? formatPaiseToINR(selectedCommittee.feePaise)
      : 'INR [Fee Placeholder]';

  return (
    <div ref={rootRef}>
      {/* Compact Mobile Progress Bar */}
      <div className="border-b border-antique-gold/25 bg-midnight-navy/95 px-gutter-md py-2 lg:hidden">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-gutter-md pb-1.5">
          <span className="font-label text-label-sm uppercase text-antique-gold">
            Delegate Application
          </span>
          <span className="font-label text-label-sm uppercase tabular-nums text-ice-blue">
            Step 0{stage} / 05
          </span>
        </div>
        <div
          className="grid grid-cols-5 gap-1.5"
          role="progressbar"
          aria-label="Registration progress"
          aria-valuemin={1}
          aria-valuemax={5}
          aria-valuenow={stage}
        >
          {STEPS.map((s) => (
            <div
              key={s.num}
              className={`h-1 rounded-none ${
                s.num <= stage ? 'bg-antique-gold' : 'bg-antique-gold/25'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-[1360px] grid-cols-12 items-start gap-gutter-xl px-gutter-md py-gutter-lg lg:px-gutter-lg lg:py-section">
        {/* Left Sticky Progress & Architecture Rail */}
        <aside className="col-span-12 hidden lg:sticky lg:top-28 lg:col-span-4 lg:flex lg:flex-col lg:gap-gutter-lg">
          <div className="flex flex-col gap-gutter-lg rounded-sm border border-antique-gold/50 bg-midnight-navy p-gutter-xl text-pure-white">
            <div>
              <span className="font-label text-label-md uppercase text-antique-gold">
                Inaugural Edition
              </span>
              <h1 className="mt-1 font-headline text-headline-lg text-pure-white">
                Delegate Application
              </h1>
              <p className="mt-2 font-body text-body-md text-ice-blue">
                Passwordless registration gated by Email OTP and server-verified
                Razorpay checkout.
              </p>
            </div>

            <ol className="flex flex-col gap-gutter-md border-t border-antique-gold/25 pt-gutter-lg">
              {STEPS.map((s) => {
                const isCurrent = s.num === stage;
                const isDone = s.num < stage;
                return (
                  <li
                    key={s.num}
                    className={`flex items-center gap-gutter-md ${
                      isCurrent
                        ? 'text-antique-gold'
                        : isDone
                          ? 'text-pure-white'
                          : 'text-ice-blue/70'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-sm border font-label text-label-md ${
                        isCurrent
                          ? 'border-antique-gold bg-antique-gold text-midnight-navy'
                          : isDone
                            ? 'border-antique-gold text-antique-gold'
                            : 'border-antique-gold/40'
                      }`}
                    >
                      0{s.num}
                    </span>
                    <span className="font-label text-label-md uppercase">
                      {s.label}
                    </span>
                  </li>
                );
              })}
            </ol>

            <div className="flex flex-col gap-1 border-t border-antique-gold/25 pt-gutter-md">
              <span className="font-label text-label-sm uppercase text-antique-gold">
                UI Preview Mode (Milestone 2)
              </span>
              <p className="font-body text-label-sm text-ice-blue/80">
                Backend persistence, hashed Email OTPs, private Storage buckets,
                and live Razorpay webhooks are wired in Milestones 3–5.
              </p>
            </div>
          </div>
        </aside>

        {/* Right Dynamic Registration Stages */}
        <section className="col-span-12 flex flex-col gap-gutter-xl lg:col-span-8">
          <div ref={stageRef}>
            {/* STAGE 1: Event & Institution Branching Form */}
            {stage === 1 ? (
              <div className="reg-stage flex flex-col gap-gutter-lg rounded-sm border border-border-hairline bg-pure-white p-gutter-md sm:p-gutter-xl">
                <div className="flex flex-wrap items-baseline justify-between gap-gutter-md border-b border-border-hairline pb-gutter-md">
                  <div>
                    <span className="font-label text-label-sm uppercase text-navy-70 lg:text-label-md">
                      Step 01 / Institutional Branching
                    </span>
                    <h2 className="font-headline text-headline-lg text-midnight-navy">
                      Select Council &amp; Institution Type
                    </h2>
                  </div>
                  <span className="rounded-sm bg-ice-blue px-2.5 py-1 font-label text-label-sm uppercase text-midnight-navy lg:bg-transparent lg:px-0 lg:py-0 lg:text-label-md lg:text-slate-accessible">
                    institution_type:{' '}
                    <strong className="text-midnight-navy">
                      {institutionType}
                    </strong>
                  </span>
                </div>

                {/* Committee Selection */}
                <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-midnight-navy">
                      Committee / Council Preference
                    </span>
                    <select
                      value={committeeId}
                      onChange={(e) => setCommitteeId(e.target.value)}
                      className="w-full rounded-sm border border-light-outline-variant bg-light-surface-card px-gutter-md py-3 text-body-md text-light-on-surface focus:border-midnight-navy"
                    >
                      {SEED_COMMITTEES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} —{' '}
                          {c.feePaise !== null
                            ? formatPaiseToINR(c.feePaise)
                            : 'INR [Fee Placeholder]'}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-midnight-navy">
                      Portfolio / Country Preference (Optional)
                    </span>
                    <input
                      type="text"
                      value={portfolioPref}
                      onChange={(e) => setPortfolioPref(e.target.value)}
                      placeholder="[Country / Portfolio Placeholder]"
                      className="w-full rounded-sm border border-light-outline-variant bg-light-surface-card px-gutter-md py-3 text-body-md text-light-on-surface placeholder:text-slate-accessible"
                    />
                  </label>
                </div>

                {/* Dynamic Institution Branch Selector */}
                <div className="flex flex-col gap-gutter-sm">
                  <span className="font-label text-label-md text-midnight-navy">
                    Institution Category (Dynamic Switch)
                  </span>
                  <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                    <button
                      type="button"
                      aria-pressed={institutionType === 'SRM'}
                      onClick={() => {
                        setInstitutionType('SRM');
                        setStage1Error(null);
                      }}
                      className={`flex items-center justify-between rounded-sm p-gutter-md text-left transition-colors ${
                        institutionType === 'SRM'
                          ? 'border-2 border-midnight-navy bg-ice-blue/40'
                          : 'border border-border-hairline bg-pure-white hover:border-antique-gold'
                      }`}
                    >
                      <div>
                        <p className="font-title text-title-md text-midnight-navy">
                          SRM Institute of Science &amp; Technology
                        </p>
                        <p className="font-body text-label-sm text-navy-70">
                          Requires SRM Registration Number
                        </p>
                      </div>
                      <span
                        className={`material-symbols-outlined ${
                          institutionType === 'SRM'
                            ? 'text-midnight-navy'
                            : 'text-slate-accessible'
                        }`}
                        aria-hidden="true"
                      >
                        {institutionType === 'SRM'
                          ? 'check_circle'
                          : 'radio_button_unchecked'}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={institutionType === 'NON_SRM'}
                      onClick={() => {
                        setInstitutionType('NON_SRM');
                        setStage1Error(null);
                      }}
                      className={`flex items-center justify-between rounded-sm p-gutter-md text-left transition-colors ${
                        institutionType === 'NON_SRM'
                          ? 'border-2 border-midnight-navy bg-ice-blue/40'
                          : 'border border-border-hairline bg-pure-white hover:border-antique-gold'
                      }`}
                    >
                      <div>
                        <p className="font-title text-title-md text-midnight-navy">
                          Other College / Institution
                        </p>
                        <p className="font-body text-label-sm text-slate-accessible">
                          Requires Private College ID Upload
                        </p>
                      </div>
                      <span
                        className={`material-symbols-outlined ${
                          institutionType === 'NON_SRM'
                            ? 'text-midnight-navy'
                            : 'text-slate-accessible'
                        }`}
                        aria-hidden="true"
                      >
                        {institutionType === 'NON_SRM'
                          ? 'check_circle'
                          : 'radio_button_unchecked'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Common Delegate Fields */}
                <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-midnight-navy">
                      Full Name *
                    </span>
                    <input
                      type="text"
                      autoComplete="name"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Delegate full legal name"
                      className="w-full rounded-sm border border-light-outline-variant bg-light-surface-card px-gutter-md py-3 text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-midnight-navy">
                      Email Address (OTP Required) *
                    </span>
                    <input
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="delegate@institution.edu"
                      className="w-full rounded-sm border border-light-outline-variant bg-light-surface-card px-gutter-md py-3 text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-midnight-navy">
                      Phone Number *
                    </span>
                    <input
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 9XXXXXXXXX"
                      className="w-full rounded-sm border border-light-outline-variant bg-light-surface-card px-gutter-md py-3 text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-midnight-navy">
                      Department &amp; Year of Study (Optional)
                    </span>
                    <input
                      type="text"
                      value={deptYear}
                      onChange={(e) => setDeptYear(e.target.value)}
                      placeholder="e.g., Law / CSE • Year II"
                      className="w-full rounded-sm border border-light-outline-variant bg-light-surface-card px-gutter-md py-3 text-body-md"
                    />
                  </label>
                </div>

                {/* Institution-Specific Branch */}
                <div
                  ref={branchRef}
                  className="border-t border-border-hairline pt-gutter-lg"
                >
                  {institutionType === 'SRM' ? (
                    <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-midnight-navy">
                          SRM Campus / Institution *
                        </span>
                        <select
                          value={srmCampus}
                          onChange={(e) => setSrmCampus(e.target.value)}
                          className="w-full rounded-sm border border-light-outline-variant bg-light-surface-card px-gutter-md py-3 text-body-md"
                        >
                          {SRM_CAMPUSES.map((campus) => (
                            <option key={campus} value={campus}>
                              {campus}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-midnight-navy">
                          SRM Registration Number *
                        </span>
                        <input
                          type="text"
                          value={srmRegNo}
                          onChange={(e) => setSrmRegNo(e.target.value)}
                          placeholder="Enter official SRM registration number"
                          className={`w-full rounded-sm border bg-light-surface-card px-gutter-md py-3 text-body-md uppercase ${
                            srmRegNo.length > 0 && !srmValidation.valid
                              ? 'border-error'
                              : 'border-light-outline-variant'
                          }`}
                        />
                        <span
                          className={`font-body text-label-sm ${
                            srmRegNo.length === 0
                              ? 'text-slate-accessible'
                              : srmValidation.valid
                                ? 'text-success'
                                : 'text-error'
                          }`}
                        >
                          {srmRegNo.length === 0
                            ? SRM_REG_NO_RULE.helperText
                            : srmValidation.valid
                              ? 'Accepted under configurable SRM validation rule (College ID upload hidden).'
                              : srmValidation.error}
                        </span>
                      </label>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-gutter-md">
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-midnight-navy">
                          College / Institution Name *
                        </span>
                        <input
                          type="text"
                          autoComplete="organization"
                          value={nonSrmCollege}
                          onChange={(e) => setNonSrmCollege(e.target.value)}
                          placeholder="Enter your college or university name"
                          className="w-full rounded-sm border border-light-outline-variant bg-light-surface-card px-gutter-md py-3 text-body-md"
                        />
                      </label>

                      <div className="flex flex-col gap-gutter-sm rounded-sm border border-border-hairline bg-light-surface p-gutter-lg">
                        <div className="flex items-center justify-between gap-gutter-md">
                          <div>
                            <span className="font-label text-label-md text-midnight-navy">
                              College ID Card Upload (Private Bucket) *
                            </span>
                            <p className="font-body text-label-sm text-slate-accessible">
                              JPG, JPEG, or PNG • Max 5 MB • Stored privately,
                              never exposed as public URL.
                            </p>
                          </div>
                          <span
                            className="material-symbols-outlined text-navy-70"
                            aria-hidden="true"
                          >
                            lock
                          </span>
                        </div>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png"
                          onChange={handleFileChange}
                          className="text-body-md text-midnight-navy"
                        />
                        {uploadError ? (
                          <p className="font-body text-label-sm text-error" role="alert">
                            {uploadError}
                          </p>
                        ) : null}
                        {collegeIdFile && uploadProgress > 0 ? (
                          <div className="flex flex-col gap-1">
                            <div className="h-1.5 w-full overflow-hidden bg-border-hairline">
                              <div
                                ref={uploadBarRef}
                                className="h-full bg-antique-gold"
                                style={{ width: `${uploadProgress}%` }}
                              />
                            </div>
                            <span className="font-label text-label-sm text-success">
                              Ready for private upload: {collegeIdFile.name} (
                              {(collegeIdFile.size / 1024).toFixed(0)} KB) —
                              restricted staff access only.
                            </span>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  )}
                </div>

                <label className="flex items-start gap-gutter-sm pt-gutter-sm">
                  <input
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                    className="mt-1 rounded-sm border-midnight-navy text-midnight-navy"
                  />
                  <span className="font-body text-body-md text-light-on-surface-variant">
                    I agree to the SRMMUN Rules of Procedure, individual delegate
                    eligibility policy, privacy notice, and verification terms.
                  </span>
                </label>

                {stage1Error ? (
                  <div
                    ref={errRef}
                    role="alert"
                    className="rounded-sm border border-error bg-error/10 p-gutter-md font-body text-body-md text-error"
                  >
                    {stage1Error}
                  </div>
                ) : null}

                <div className="flex items-center justify-end border-t border-border-hairline pt-gutter-sm">
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    data-component-type="button"
                    className="inline-flex w-full items-center justify-center gap-gutter-sm rounded-sm bg-light-primary px-gutter-xl py-3 text-light-on-primary transition-colors hover:bg-navy-80 sm:w-auto"
                  >
                    <span className="font-label text-label-lg uppercase">
                      Send 6-Digit Email OTP
                    </span>
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                </div>
              </div>
            ) : null}

            {/* STAGE 2: Mandatory Email OTP Gate */}
            {stage === 2 ? (
              <div className="reg-stage flex flex-col gap-gutter-lg rounded-sm border border-border-hairline bg-pure-white p-gutter-md sm:p-gutter-xl">
                <div className="border-b border-border-hairline pb-gutter-md">
                  <span className="font-label text-label-md uppercase text-navy-70">
                    Step 02 / Mandatory Verification Gate
                  </span>
                  <h2 className="font-headline text-headline-lg text-midnight-navy">
                    Verify Your Email Identity
                  </h2>
                  <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
                    Enter the 6-digit code sent to{' '}
                    <strong className="text-midnight-navy">
                      {maskEmail(email)}
                    </strong>
                    . Payment remains locked until verified.
                  </p>
                </div>

                <CodeSlots
                  digits={otpDigits}
                  onChange={(nextDigits) => {
                    setOtpDigits(nextDigits);
                    if (otpStatus === 'error') {
                      setOtpStatus('idle');
                      setOtpFeedback(null);
                    }
                  }}
                  status={otpStatus}
                  autoFocus
                  onResendRequest={handleResendOtp}
                  resendCooldownSeconds={cooldownSeconds}
                />

                <div className="flex flex-wrap items-center justify-between gap-gutter-md rounded-sm border border-border-hairline bg-light-surface p-gutter-md">
                  <span className="font-label text-label-md tabular-nums text-navy-70">
                    Expires in {String(Math.floor(expirySeconds / 60)).padStart(2, '0')}:
                    {String(expirySeconds % 60).padStart(2, '0')} • Max{' '}
                    {OTP_POLICY.maxAttempts} attempts • Hashed server-side
                  </span>
                  <button
                    type="button"
                    disabled={cooldownSeconds > 0 || otpStatus === 'verifying'}
                    onClick={handleResendOtp}
                    className={`font-label text-label-md uppercase text-midnight-navy underline ${
                      cooldownSeconds > 0 || otpStatus === 'verifying'
                        ? 'cursor-not-allowed opacity-50'
                        : ''
                    }`}
                  >
                    {cooldownSeconds > 0
                      ? `Resend OTP (${cooldownSeconds}s cooldown)`
                      : 'Resend OTP Now'}
                  </button>
                </div>

                {otpFeedback ? (
                  <div
                    role="status"
                    className={`rounded-sm border p-gutter-md font-body text-body-md ${
                      otpFeedback.tone === 'error'
                        ? 'border-error bg-error/10 text-error'
                        : otpFeedback.tone === 'success'
                          ? 'border-success bg-success/10 text-success'
                          : 'border-antique-gold bg-light-surface text-midnight-navy'
                    }`}
                  >
                    {otpFeedback.message}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-gutter-md border-t border-border-hairline pt-gutter-sm">
                  <button
                    type="button"
                    disabled={otpStatus === 'verifying'}
                    onClick={() => goToStage(1)}
                    className="font-label text-label-md uppercase text-slate-accessible hover:text-midnight-navy disabled:opacity-50"
                  >
                    ← Edit Details
                  </button>
                  <button
                    type="button"
                    disabled={otpStatus === 'verifying' || otpStatus === 'expired'}
                    onClick={handleVerifyOtp}
                    data-component-type="button"
                    className="inline-flex items-center gap-gutter-sm rounded-sm bg-light-primary px-gutter-xl py-3 text-light-on-primary hover:bg-navy-80 disabled:opacity-55"
                  >
                    <span className="font-label text-label-lg uppercase">
                      {otpStatus === 'verifying'
                        ? 'Verifying OTP…'
                        : 'Verify OTP & Continue'}
                    </span>
                  </button>
                </div>
              </div>
            ) : null}

            {/* STAGE 3: Pending Registration Review */}
            {stage === 3 ? (
              <div className="reg-stage flex flex-col gap-gutter-lg rounded-sm border border-border-hairline bg-pure-white p-gutter-md sm:p-gutter-xl">
                <div className="flex items-center justify-between border-b border-border-hairline pb-gutter-md">
                  <div>
                    <span className="font-label text-label-md uppercase text-success">
                      Email Verified • Registration PENDING
                    </span>
                    <h2 className="font-headline text-headline-lg text-midnight-navy">
                      Review Application Summary
                    </h2>
                  </div>
                  <span
                    className="material-symbols-outlined text-headline-lg text-success"
                    aria-hidden="true"
                  >
                    verified
                  </span>
                </div>

                <dl className="grid grid-cols-1 gap-gutter-md rounded-sm border border-border-hairline bg-light-surface p-gutter-lg md:grid-cols-2">
                  <div>
                    <dt className="font-label text-label-sm uppercase text-slate-accessible">
                      Delegate Name
                    </dt>
                    <dd className="font-title text-title-md text-midnight-navy">
                      {fullName}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm uppercase text-slate-accessible">
                      Institution Type
                    </dt>
                    <dd className="font-title text-title-md text-midnight-navy">
                      {institutionType === 'SRM'
                        ? `SRM (${srmCampus})`
                        : `NON_SRM (${nonSrmCollege})`}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm uppercase text-slate-accessible">
                      Credential / ID Status
                    </dt>
                    <dd className="font-title text-title-md text-midnight-navy">
                      {institutionType === 'SRM'
                        ? srmRegNo.trim().toUpperCase()
                        : `Private ID Attached (${collegeIdFile?.name ?? 'File'})`}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm uppercase text-slate-accessible">
                      Selected Council
                    </dt>
                    <dd className="font-title text-title-md text-midnight-navy">
                      {selectedCommittee.title}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm uppercase text-slate-accessible">
                      Payable Amount (DB Authoritative)
                    </dt>
                    <dd className="font-headline text-headline-md tabular-nums text-midnight-navy">
                      {feeDisplay}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm uppercase text-slate-accessible">
                      Verified Email
                    </dt>
                    <dd className="font-title text-title-md text-midnight-navy">
                      {email}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center justify-between gap-gutter-md border-t border-border-hairline pt-gutter-sm">
                  <button
                    type="button"
                    onClick={() => goToStage(1)}
                    className="font-label text-label-md uppercase text-slate-accessible hover:text-midnight-navy"
                  >
                    ← Modify Before Payment
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentFeedback(null);
                      goToStage(4);
                    }}
                    data-component-type="button"
                    className="inline-flex items-center gap-gutter-sm rounded-sm bg-antique-gold px-gutter-xl py-3 font-label text-label-lg uppercase text-midnight-navy hover:bg-gold-tint"
                  >
                    Proceed to Razorpay Checkout →
                  </button>
                </div>
              </div>
            ) : null}

            {/* STAGE 4: Razorpay Standard Checkout (Milestone 2 UI Simulation) */}
            {stage === 4 ? (
              <div className="reg-stage flex flex-col gap-gutter-lg rounded-sm border border-antique-gold/50 bg-midnight-navy p-gutter-md text-pure-white sm:p-gutter-xl">
                <div className="flex items-center justify-between border-b border-antique-gold/25 pb-gutter-md">
                  <div>
                    <span className="font-label text-label-md uppercase text-antique-gold">
                      Step 04 / Razorpay Standard Checkout (Preview)
                    </span>
                    <h2 className="font-headline text-headline-lg text-pure-white">
                      Complete Delegate Fee Settlement
                    </h2>
                  </div>
                  <span
                    className="material-symbols-outlined text-headline-lg text-antique-gold"
                    aria-hidden="true"
                  >
                    lock
                  </span>
                </div>

                <p className="font-body text-body-md text-ice-blue">
                  Orders are created server-side in integer paise from database
                  council records. HMAC signature and raw-body webhooks confirm
                  payment idempotently. No card or UPI credentials are stored on
                  our servers.
                </p>

                {paymentFeedback ? (
                  <div
                    role="status"
                    className={`rounded-sm border p-gutter-md font-body text-body-md ${
                      paymentFeedback.tone === 'error'
                        ? 'border-error bg-error/20 text-pure-white'
                        : 'border-success bg-success/20 text-pure-white'
                    }`}
                  >
                    {paymentFeedback.message}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-gutter-md">
                  <button
                    type="button"
                    onClick={handleSimulateSuccess}
                    className="rounded-sm bg-antique-gold px-gutter-lg py-3 font-label text-label-lg uppercase text-midnight-navy transition-colors hover:bg-gold-tint"
                  >
                    Simulate Captured Payment
                  </button>
                  <button
                    type="button"
                    onClick={handleSimulateFail}
                    className="rounded-sm border border-error bg-transparent px-gutter-lg py-3 font-label text-label-lg uppercase text-pure-white transition-colors hover:bg-error/20"
                  >
                    Simulate Failed Checkout
                  </button>
                </div>
              </div>
            ) : null}

            {/* STAGE 5: Confirmation & Opaque QR Pass */}
            {stage === 5 ? (
              <div className="reg-stage flex flex-col gap-gutter-lg rounded-sm border-2 border-antique-gold bg-pure-white p-gutter-md sm:p-gutter-xl">
                <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-border-hairline pb-gutter-md">
                  <div>
                    <span className="font-label text-label-md uppercase text-success">
                      Payment Captured • Registration CONFIRMED
                    </span>
                    <h2 className="font-headline text-headline-lg text-midnight-navy">
                      Official Delegate Pass Issued
                    </h2>
                  </div>
                  <span className="rounded-sm border border-antique-gold px-3 py-1 font-label text-label-lg tabular-nums text-midnight-navy">
                    [SRMMUN-2026-XXX]
                  </span>
                </div>

                <div className="grid grid-cols-1 items-center gap-gutter-lg md:grid-cols-3">
                  <div className="flex flex-col gap-gutter-sm md:col-span-2">
                    <p className="font-body text-body-md text-light-on-surface">
                      Your opaque QR entry pass contains no personal data when
                      scanned by a standard camera and is validated atomically at
                      check-in. A confirmation email with your pass and receipt
                      will also be dispatched in Milestone 5.
                    </p>
                    <div className="flex flex-wrap gap-gutter-md pt-gutter-sm">
                      <Link
                        to="/dashboard"
                        className="rounded-sm bg-midnight-navy px-gutter-lg py-3 font-label text-label-lg uppercase text-pure-white transition-colors hover:bg-navy-80"
                      >
                        Open Delegate Dashboard →
                      </Link>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="rounded-sm border border-border-hairline bg-light-surface px-gutter-lg py-3 font-label text-label-lg uppercase text-midnight-navy hover:border-antique-gold"
                      >
                        Print Receipt / Pass
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-2 rounded-sm border border-border-hairline bg-light-surface p-gutter-md">
                    <div className="flex h-28 w-28 items-center justify-center rounded-sm bg-midnight-navy text-pure-white">
                      <span
                        className="material-symbols-outlined text-display-md"
                        aria-hidden="true"
                      >
                        qr_code_2
                      </span>
                    </div>
                    <span className="font-label text-label-sm uppercase text-slate-accessible">
                      Opaque QR Token
                    </span>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
