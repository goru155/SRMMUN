import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  animate,
  EASE_EDITORIAL,
  prefersReducedMotion,
  stagger,
} from '@/animations/motion';
import { OtpInputGroup } from '@/components/registration/OtpInputGroup';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { OTP_POLICY } from '@/lib/constants';
import { formatPaiseToINR } from '@/lib/format';
import { isValidEmail } from '@/lib/validation';
import { getPublishedEvents } from '@/services/public-data';
import { requireSupabase } from '@/services/supabase';
import {
  createPendingRegistration,
  getRegistrationConfig,
  sendEmailOtp,
  verifyEmailOtp,
  type PendingRegistration,
  type RegistrationConfig,
} from '@/services/registration';
import type { CommitteeItem, InstitutionType } from '@/types';

const STEPS = [
  { num: 1, label: 'Institution & Details' },
  { num: 2, label: 'Email OTP Gate' },
  { num: 3, label: 'Pending Seat Hold' },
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
  const errRef = useRef<HTMLDivElement | null>(null);

  const preselectedSlug = searchParams.get('committee');
  const [stage, setStage] = useState<1 | 2 | 3>(1);
  const [events, setEvents] = useState<CommitteeItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [registrationConfig, setRegistrationConfig] = useState<RegistrationConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [committeeId, setCommitteeId] = useState('');
  const [portfolioPref, setPortfolioPref] = useState('');
  const [institutionType, setInstitutionType] = useState<InstitutionType>('SRM');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('');

  // SRM fields
  const [srmCampus, setSrmCampus] = useState('');
  const [srmRegNo, setSrmRegNo] = useState('');

  // NON_SRM fields
  const [nonSrmCollege, setNonSrmCollege] = useState('');

  const [consentChecked, setConsentChecked] = useState(true);
  const [stage1Error, setStage1Error] = useState<string | null>(null);

  // Stage 2 OTP state
  const [otpDigits, setOtpDigits] = useState<string[]>(Array(OTP_POLICY.length).fill(''));
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verificationToken, setVerificationToken] = useState<string | null>(null);
  const [pendingRegistration, setPendingRegistration] = useState<PendingRegistration | null>(null);
  const [otpFeedback, setOtpFeedback] = useState<{
    tone: 'info' | 'error' | 'success';
    message: string;
  } | null>(null);

  const selectedCommittee = events.find((c) => c.id === committeeId);
  const registrationFee = pendingRegistration
    ? pendingRegistration.amount_paise
    : selectedCommittee?.feePaise ?? null;

  const srmRegistrationValid = (() => {
    if (!registrationConfig?.srm_registration_regex) return false;
    try { return new RegExp(registrationConfig.srm_registration_regex).test(srmRegNo.trim()); }
    catch { return false; }
  })();
  const srmRegistrationComplete = srmRegNo.trim().length >= 15;

  useEffect(() => {
    let active = true;
    Promise.allSettled([getPublishedEvents(), getRegistrationConfig()]).then(([eventResult, configResult]) => {
      if (!active) return;
      if (eventResult.status === 'fulfilled') {
        const openEvents = eventResult.value.filter((event) => event.registrationOpen);
        setEvents(openEvents);
        const preselected = openEvents.find((event) => event.slug === preselectedSlug || event.id === preselectedSlug);
        setCommitteeId(preselected?.id ?? openEvents[0]?.id ?? '');
      } else {
        setEventsError('Could not load events from the database. Please try again later.');
      }
      setEventsLoading(false);
      if (configResult.status === 'fulfilled') {
        setRegistrationConfig(configResult.value);
        setSrmCampus((current) => current || configResult.value.srm_institutions[0] || '');
      }
      else setConfigError('Registration settings could not be loaded.');
    });
    return () => { active = false; };
  }, [preselectedSlug]);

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

  // Resend cooldown timer when on Stage 2
  useEffect(() => {
    if (stage !== 2 || cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, cooldownSeconds]);

  const goToStage = (nextStage: 1 | 2 | 3) => {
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

  const handleSendOtp = async () => {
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
    if (institutionType === 'SRM' && !srmRegistrationValid) {
      setStage1Error(
        registrationConfig?.srm_registration_regex
          ? 'The SRM registration number does not match the configured format.'
          : 'SRM registration rules are not configured yet. Please contact the organizers.',
      );
      triggerErrorShake();
      return;
    }
    if (institutionType === 'SRM' && !srmCampus.trim()) {
      setStage1Error('Please enter your SRM campus or institution.');
      triggerErrorShake();
      return;
    }
    if (institutionType === 'NON_SRM') {
      if (!nonSrmCollege.trim()) {
        setStage1Error('Please enter your college or institution name.');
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

    if (!committeeId || !selectedCommittee) {
      setStage1Error('There are no open events available for registration right now.');
      return;
    }
    if (!registrationConfig) {
      setStage1Error(configError ?? 'Registration settings are still loading. Please try again.');
      return;
    }
    setIsSubmitting(true);
    setOtpFeedback(null);
    try {
      await sendEmailOtp(email, 'registration');
      setVerificationToken(null);
      setOtpDigits(Array(OTP_POLICY.length).fill(''));
      setCooldownSeconds(OTP_POLICY.resendCooldownSeconds);
      goToStage(2);
    } catch (error) {
      setStage1Error(error instanceof Error ? error.message : 'Unable to send a verification code.');
      triggerErrorShake();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldownSeconds > 0) return;
    setIsSubmitting(true);
    try {
      await sendEmailOtp(email, 'registration');
      setVerificationToken(null);
      setOtpDigits(Array(OTP_POLICY.length).fill(''));
      setCooldownSeconds(OTP_POLICY.resendCooldownSeconds);
      setOtpFeedback({ tone: 'info', message: 'A fresh 6-digit verification code was sent.' });
    } catch (error) {
      setOtpFeedback({ tone: 'error', message: error instanceof Error ? error.message : 'Unable to resend the code.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    const code = otpDigits.join('');
    if (!verificationToken && code.length < OTP_POLICY.length) {
      setOtpFeedback({ tone: 'error', message: 'Enter all 6 digits from your email.' });
      return;
    }
    setIsSubmitting(true);
    setOtpFeedback(null);
    try {
      let verifiedToken = verificationToken;
      if (!verifiedToken) {
        const verified = await verifyEmailOtp(email, code, 'registration');
        const { error: sessionError } = await requireSupabase().auth.verifyOtp({
          token_hash: verified.authTokenHash,
          type: 'magiclink',
        });
        if (sessionError) throw sessionError;
        verifiedToken = verified.verificationToken;
        setVerificationToken(verifiedToken);
      }

      const registration = await createPendingRegistration({
        email,
        full_name: fullName.trim(),
        phone: phone.trim(),
        department: department.trim(),
        year_of_study: yearOfStudy ? Number(yearOfStudy) : null,
        portfolio_preference: portfolioPref.trim(),
        event_id: committeeId,
        institution_type: institutionType,
        institution_name: institutionType === 'SRM' ? srmCampus : nonSrmCollege.trim(),
        srm_registration_number: institutionType === 'SRM' ? srmRegNo.trim().toUpperCase() : null,
        verification_token: verifiedToken!,
      });
      setPendingRegistration(registration);
      setOtpFeedback({ tone: 'success', message: 'Email verified and your registration is safely on hold.' });
      goToStage(3);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to verify the code.';
      setOtpFeedback({ tone: 'error', message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div ref={rootRef}>
      {/* Compact Mobile Progress Bar */}
      <div className="border-b border-antique-gold/25 bg-midnight-navy/95 px-gutter-md py-2 lg:hidden">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-gutter-md pb-1.5">
          <span className="font-label text-label-sm uppercase text-antique-gold">
            Delegate Application
          </span>
          <span className="font-label text-label-sm uppercase tabular-nums text-ice-blue">
            Step 0{Math.min(stage, 3)} / 03
          </span>
        </div>
        <div
          className="grid grid-cols-3 gap-1.5"
          role="progressbar"
          aria-label="Registration progress"
          aria-valuemin={1}
          aria-valuemax={3}
          aria-valuenow={Math.min(stage, 3)}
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
                Verify your email, reserve an available event seat, and review
                your registration from the participant dashboard.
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
                Live registration
              </span>
              <p className="font-body text-label-sm text-ice-blue/80">
                Your email code, institution checks, registration limits, and temporary
                seat reservation are handled by Supabase.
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

                {eventsError || configError || (!eventsLoading && events.length === 0) ? (
                  <div role="status" className="rounded-sm border border-antique-gold bg-light-surface p-gutter-md font-body text-body-md text-midnight-navy">
                    {eventsError ?? configError ?? 'Registration is not open for any event yet. Please check back later.'}
                  </div>
                ) : null}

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
                      {eventsLoading ? <option value="">Loading events…</option> : null}
                      {!eventsLoading && events.length === 0 ? <option value="">No open events</option> : null}
                      {events.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} — {c.feePaise == null ? 'Fee to be announced' : formatPaiseToINR(c.feePaise)}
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
                      Department (Optional)
                    </span>
                    <input
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="e.g., Law or Computer Science"
                      className="w-full rounded-sm border border-light-outline-variant bg-light-surface-card px-gutter-md py-3 text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-midnight-navy">Year of Study (Optional)</span>
                    <select value={yearOfStudy} onChange={(e) => setYearOfStudy(e.target.value)} className="w-full rounded-sm border border-light-outline-variant bg-light-surface-card px-gutter-md py-3 text-body-md">
                      <option value="">Select year</option>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((year) => <option key={year} value={year}>Year {year}</option>)}
                    </select>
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
                        {registrationConfig?.srm_institutions.length ? (
                          <select
                            value={srmCampus}
                            onChange={(e) => setSrmCampus(e.target.value)}
                            className="w-full rounded-sm border border-light-outline-variant bg-light-surface-card px-gutter-md py-3 text-body-md"
                          >
                            {registrationConfig.srm_institutions.map((campus) => (
                              <option key={campus} value={campus}>{campus}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={srmCampus}
                            onChange={(e) => setSrmCampus(e.target.value)}
                            placeholder="Enter your SRM campus"
                            className="w-full rounded-sm border border-light-outline-variant bg-light-surface-card px-gutter-md py-3 text-body-md"
                          />
                        )}
                      </label>
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-midnight-navy">
                          SRM Registration Number *
                        </span>
                        <input
                          type="text"
                          value={srmRegNo}
                          onChange={(e) => setSrmRegNo(e.target.value.toUpperCase())}
                          maxLength={15}
                          autoCapitalize="characters"
                          placeholder="Enter official SRM registration number"
                          className={`w-full rounded-sm border bg-light-surface-card px-gutter-md py-3 text-body-md uppercase ${
                            srmRegistrationComplete && !srmRegistrationValid
                              ? 'border-error'
                              : 'border-light-outline-variant'
                          }`}
                        />
                        <span
                          className={`font-body text-label-sm ${
                            !srmRegNo.trim()
                              ? 'text-slate-accessible'
                              : srmRegistrationValid
                                ? 'text-success'
                                : srmRegistrationComplete
                                  ? 'text-error'
                                  : 'text-slate-accessible'
                          }`}
                        >
                          {!srmRegNo.trim()
                            ? registrationConfig?.srm_registration_regex ? 'Format: 2 capital letters followed by 13 digits.' : 'SRM registration format has not been configured yet.'
                            : srmRegistrationValid
                              ? 'Accepted under the organizer-configured SRM validation rule.'
                              : srmRegistrationComplete
                                ? 'This complete number does not match the required format.'
                                : 'Keep typing; the number is checked once all 15 characters are entered.'}
                        </span>
                      </label>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-gutter-md">
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-midnight-navy">
                          College / Institution Name *
                        </span>
                        {registrationConfig?.non_srm_institution_mode === 'SEARCHABLE_LIST' ? (
                          <select
                            value={nonSrmCollege}
                            onChange={(e) => setNonSrmCollege(e.target.value)}
                            className="w-full rounded-sm border border-light-outline-variant bg-light-surface-card px-gutter-md py-3 text-body-md"
                          >
                            <option value="">Choose your college</option>
                            {registrationConfig.non_srm_institutions.map((college) => (
                              <option key={college} value={college}>{college}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            autoComplete="organization"
                            value={nonSrmCollege}
                            onChange={(e) => setNonSrmCollege(e.target.value)}
                            placeholder="Enter your college or university name"
                            className="w-full rounded-sm border border-light-outline-variant bg-light-surface-card px-gutter-md py-3 text-body-md"
                          />
                        )}
                      </label>
                      <p className="-mt-gutter-sm font-body text-label-sm text-slate-accessible">
                        Open to delegates from any institution. Enter your college name; no ID upload is required.
                      </p>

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
                    disabled={isSubmitting || eventsLoading || !selectedCommittee}
                    data-component-type="button"
                    className="inline-flex w-full items-center justify-center gap-gutter-sm rounded-sm bg-light-primary px-gutter-xl py-3 text-light-on-primary transition-colors hover:bg-navy-80 sm:w-auto"
                  >
                    <span className="font-label text-label-lg uppercase">
                      {isSubmitting ? 'Sending…' : 'Send 6-Digit Email OTP'}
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

                <OtpInputGroup digits={otpDigits} onChange={setOtpDigits} />

                <div className="flex flex-wrap items-center justify-between gap-gutter-md rounded-sm border border-border-hairline bg-light-surface p-gutter-md">
                  <span className="font-label text-label-md tabular-nums text-navy-70">
                    Code expires in {Math.floor(OTP_POLICY.expirySeconds / 60)} minutes • Max {OTP_POLICY.maxAttempts} attempts •
                    Hashed server-side
                  </span>
                  <button
                    type="button"
                    disabled={cooldownSeconds > 0 || isSubmitting}
                    onClick={handleResendOtp}
                    className={`font-label text-label-md uppercase text-midnight-navy underline ${
                      cooldownSeconds > 0 ? 'cursor-not-allowed opacity-50' : ''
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
                    onClick={() => goToStage(1)}
                    disabled={isSubmitting}
                    className="font-label text-label-md uppercase text-slate-accessible hover:text-midnight-navy"
                  >
                    ← Edit Details
                  </button>
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    disabled={isSubmitting}
                    data-component-type="button"
                    className="inline-flex items-center gap-gutter-sm rounded-sm bg-light-primary px-gutter-xl py-3 text-light-on-primary hover:bg-navy-80"
                  >
                    <span className="font-label text-label-lg uppercase">
                      {isSubmitting ? 'Verifying…' : verificationToken ? 'Finish Registration' : 'Verify OTP & Continue'}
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
                      Registration created • 15-minute seat hold active
                    </span>
                    <h2 className="font-headline text-headline-lg text-midnight-navy">
                      Your application is in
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
                      Registration Details
                    </dt>
                    <dd className="font-title text-title-md text-midnight-navy">
                      {institutionType === 'SRM' ? srmRegNo.trim().toUpperCase() : nonSrmCollege}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm uppercase text-slate-accessible">
                      Selected Council
                    </dt>
                    <dd className="font-title text-title-md text-midnight-navy">
                      {selectedCommittee?.title ?? 'Selected event'}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm uppercase text-slate-accessible">
                      Payable Amount (DB Authoritative)
                    </dt>
                    <dd className="font-headline text-headline-md tabular-nums text-midnight-navy">
                      {registrationFee == null ? 'Fee to be announced' : formatPaiseToINR(registrationFee)}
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

                <div className="rounded-sm border border-antique-gold bg-light-surface p-gutter-md font-body text-body-md text-midnight-navy">
                  <p><strong>Registration code:</strong> {pendingRegistration?.registration_code}</p>
                  <p className="mt-1"><strong>Seat hold ends:</strong> {pendingRegistration ? new Date(pendingRegistration.reservation_expires_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST' : '15 minutes after registration'}</p>
                  <p className="mt-2">Payment will be added in the next milestone. Your pending registration currently reserves one seat.</p>
                </div>
                <div className="flex justify-end border-t border-border-hairline pt-gutter-sm">
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center gap-gutter-sm rounded-sm bg-light-primary px-gutter-xl py-3 font-label text-label-lg uppercase text-light-on-primary hover:bg-navy-80"
                  >
                    Open participant dashboard →
                  </Link>
                </div>
              </div>
            ) : null}

          </div>
        </section>
      </div>
    </div>
  );
}
