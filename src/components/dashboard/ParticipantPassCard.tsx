import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  animate,
  EASE_EDITORIAL,
  prefersReducedMotion,
} from '@/animations/motion';
import { formatPaiseToINR } from '@/lib/format';
import { BRAND_ASSETS, SEED_SITE_SETTINGS } from '@/services/seedData';
import type { ParticipantRegistrationView } from '@/types';
import { HoloCard } from './HoloCard';

type CardTab = 'credential' | 'settlement' | 'schedule';

export interface ParticipantPassCardProps {
  registration: ParticipantRegistrationView;
}

export function ParticipantPassCard({
  registration,
}: ParticipantPassCardProps) {
  const cardRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const [activeTab, setActiveTab] = useState<CardTab>('credential');
  const [copiedToken, setCopiedToken] = useState(false);
  const [crestError, setCrestError] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion() || !cardRef.current) return;
    const anim = animate(cardRef.current, {
      translateY: [24, 0],
      opacity: [0.5, 1],
      duration: 750,
      ease: EASE_EDITORIAL,
    });
    return () => {
      anim.revert();
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion() || !panelRef.current) return;
    const anim = animate(panelRef.current, {
      opacity: [0, 1],
      translateY: [8, 0],
      duration: 260,
      ease: EASE_EDITORIAL,
    });
    return () => {
      anim.revert();
    };
  }, [activeTab]);

  const opaqueToken = registration.pass?.qrToken ?? 'SRMMUN-PASS-8F3A9C';

  const handleCopyToken = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(opaqueToken);
      }
    } catch {
      // Clipboard API may be blocked in insecure contexts; still show feedback.
    }
    setCopiedToken(true);
    window.setTimeout(() => setCopiedToken(false), 3000);
  };

  const maskedInstitutionDetail =
    registration.institutionType === 'SRM'
      ? `SRM (${registration.srmRegistrationNumber ?? 'Verified'})`
      : `NON_SRM (${registration.institutionName})`;

  const amountDisplay =
    registration.amountPaise > 0
      ? formatPaiseToINR(registration.amountPaise)
      : 'INR [Fee Placeholder]';

  return (
    <HoloCard className="w-full max-w-[440px] rounded-2xl">
      <article
        ref={cardRef}
        id="delegate-id-card"
        className="delegate-id-card relative flex w-full flex-col items-center gap-gutter-md overflow-hidden rounded-2xl border-2 border-antique-gold bg-pure-white p-gutter-md text-midnight-navy shadow-lg sm:p-gutter-xl"
      >
      {/* Top-left & Bottom-right Sweeping Navy/Gold Curved Corner Ribbons */}
      <svg
        className="pointer-events-none absolute top-0 left-0 h-36 w-36 sm:h-44 sm:w-44"
        viewBox="0 0 180 180"
        fill="none"
        aria-hidden="true"
      >
        <path d="M0 0H126C86 34 46 66 0 124V0Z" fill="#071D33" />
        <path
          d="M126 0C86 34 46 66 0 124V135C52 74 92 40 138 0H126Z"
          fill="#C8A253"
        />
        <path
          d="M48 64C28 84 14 102 0 122V128C16 108 32 88 52 67L48 64Z"
          fill="#C8A253"
          opacity="0.75"
        />
      </svg>
      <svg
        className="pointer-events-none absolute right-0 bottom-0 h-32 w-32 sm:h-40 sm:w-40"
        viewBox="0 0 160 160"
        fill="none"
        aria-hidden="true"
      >
        <path d="M160 160H44C82 126 116 92 160 36V160Z" fill="#071D33" />
        <path
          d="M44 160C82 126 116 92 160 36V25C110 85 74 121 32 160H44Z"
          fill="#C8A253"
        />
        <path
          d="M116 98C132 80 146 62 160 42V36C144 56 128 76 112 95L116 98Z"
          fill="#C8A253"
          opacity="0.75"
        />
      </svg>

      {/* Subtle Center Crest Watermark */}
      {!crestError ? (
        <img
          src={BRAND_ASSETS.crestUrl}
          alt=""
          aria-hidden="true"
          onError={() => setCrestError(true)}
          className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 object-contain mix-blend-multiply sm:h-72 sm:w-72"
          style={{
            opacity: 0.06,
            filter: 'grayscale(1) contrast(1.5) brightness(1.15)',
            WebkitMaskImage:
              'radial-gradient(circle, black 45%, transparent 70%)',
            maskImage: 'radial-gradient(circle, black 45%, transparent 70%)',
          }}
        />
      ) : null}

      {/* Lanyard Die-Cut Slot */}
      <div
        className="z-10 h-3 w-14 rounded-full border border-border-hairline bg-light-surface shadow-inner sm:h-3.5 sm:w-16"
        aria-hidden="true"
      />

      {/* Crest & Brand Lockup */}
      <div className="relative z-10 flex w-full flex-col items-center gap-1 text-center">
        {!crestError ? (
          <img
            src={BRAND_ASSETS.crestUrl}
            alt="SRMMUN Official Crest"
            onError={() => setCrestError(true)}
            className="h-14 w-14 rounded-full object-contain mix-blend-multiply sm:h-16 sm:w-16"
            style={{
              filter: 'contrast(1.25) brightness(1.1)',
              WebkitMaskImage:
                'radial-gradient(circle, black 56%, transparent 74%)',
              maskImage: 'radial-gradient(circle, black 56%, transparent 74%)',
            }}
          />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-antique-gold font-display text-sm font-bold text-midnight-navy">
            SRM
          </div>
        )}

        <div className="flex w-full items-center justify-center gap-3 px-4">
          <span className="h-px max-w-10 flex-1 bg-antique-gold/70" />
          <span className="font-headline text-title-lg tracking-wider text-midnight-navy sm:text-headline-md">
            {SEED_SITE_SETTINGS.festName}
          </span>
          <span className="h-px max-w-10 flex-1 bg-antique-gold/70" />
        </div>
        <span className="font-label text-label-sm uppercase tracking-widest text-midnight-navy">
          An Initiative by {SEED_SITE_SETTINGS.hostInstitution}
        </span>

        {/* Crossed Gold/Navy Flourish */}
        <svg
          className="my-0.5 h-3 w-28"
          viewBox="0 0 120 12"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M8 6C34 6 48 3 66 10"
            stroke="#C8A253"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M112 6C86 6 72 3 54 10"
            stroke="#071D33"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>

        <div className="flex w-full items-center justify-center gap-3 px-2">
          <span className="h-px flex-1 bg-antique-gold/70" />
          <span className="font-label text-label-md font-semibold uppercase tracking-widest text-midnight-navy">
            Participant Pass
          </span>
          <span className="h-px flex-1 bg-antique-gold/70" />
        </div>
      </div>

      {/* Clickable Card Mode Tabs */}
      <div
        className="relative z-10 grid w-full grid-cols-3 gap-1.5"
        role="tablist"
        aria-label="ID Card Detail Views"
      >
        {(
          [
            { key: 'credential', label: 'Pass' },
            { key: 'settlement', label: 'Settlement' },
            { key: 'schedule', label: 'Schedule' },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-sm px-2 py-1.5 font-label text-label-sm uppercase transition-colors ${
                active
                  ? 'bg-midnight-navy text-pure-white'
                  : 'border border-antique-gold bg-pure-white text-midnight-navy hover:bg-ice-blue/40'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Active Tab Panel */}
      <div ref={panelRef} className="relative z-10 w-full">
        {activeTab === 'credential' ? (
          <div className="flex w-full flex-col items-center gap-gutter-md">
            <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-xl border-2 border-midnight-navy bg-light-surface shadow-sm sm:h-28 sm:w-28">
              <span
                className="material-symbols-outlined text-display-lg text-navy-70"
                aria-hidden="true"
              >
                person
              </span>
            </div>
            <div className="w-4/5 border-b border-antique-gold/70 pb-2.5 text-center">
              <p className="font-headline text-headline-md text-midnight-navy">
                {registration.fullName}
              </p>
              <p className="mt-0.5 font-label text-label-sm uppercase tracking-widest text-midnight-navy">
                Participant
              </p>
            </div>

            <div className="flex w-full items-stretch gap-3.5 px-2 sm:px-3">
              <div
                className="flex flex-col items-center justify-between py-1 text-midnight-navy"
                aria-hidden="true"
              >
                <span className="material-symbols-outlined text-title-md">
                  event
                </span>
                <span className="material-symbols-outlined text-title-md">
                  date_range
                </span>
                <span className="material-symbols-outlined text-title-md">
                  location_on
                </span>
                <span className="material-symbols-outlined text-title-md">
                  confirmation_number
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2.5 border-l border-midnight-navy/70 pl-3.5 text-left">
                <div>
                  <span className="block font-label text-label-sm uppercase tracking-wider text-slate-accessible">
                    Council / Event
                  </span>
                  <span className="font-body text-body-md font-semibold text-midnight-navy">
                    {registration.event.title}
                  </span>
                </div>
                <div>
                  <span className="block font-label text-label-sm uppercase tracking-wider text-slate-accessible">
                    Date
                  </span>
                  <span className="font-body text-body-md font-semibold text-midnight-navy">
                    {SEED_SITE_SETTINGS.datesLabel}
                  </span>
                </div>
                <div>
                  <span className="block font-label text-label-sm uppercase tracking-wider text-slate-accessible">
                    Venue
                  </span>
                  <span className="font-body text-body-md font-semibold text-midnight-navy">
                    {registration.event.venue ??
                      `${SEED_SITE_SETTINGS.venue}, ${SEED_SITE_SETTINGS.hostInstitution}`}
                  </span>
                </div>
                <div>
                  <span className="block font-label text-label-sm uppercase tracking-wider text-slate-accessible">
                    Registration Code
                  </span>
                  <span className="font-label text-label-lg font-semibold tabular-nums text-midnight-navy">
                    {registration.registrationCode}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === 'settlement' ? (
          <div className="flex w-full flex-col gap-2.5 rounded-sm border border-border-hairline bg-light-surface p-gutter-md text-body-md">
            <div className="flex justify-between gap-2 border-b border-border-hairline pb-1.5">
              <span className="font-label text-label-sm uppercase text-slate-accessible">
                Institution
              </span>
              <span className="font-medium text-midnight-navy">
                {maskedInstitutionDetail}
              </span>
            </div>
            <div className="flex justify-between gap-2 border-b border-border-hairline pb-1.5">
              <span className="font-label text-label-sm uppercase text-slate-accessible">
                ID Privacy
              </span>
              <span className="font-medium text-midnight-navy">
                {registration.institutionType === 'NON_SRM'
                  ? registration.collegeIdUploaded
                    ? 'Private Bucket Uploaded (Staff Only)'
                    : 'Pending ID Upload'
                  : 'Status Flag Only'}
              </span>
            </div>
            <div className="flex justify-between gap-2 border-b border-border-hairline pb-1.5">
              <span className="font-label text-label-sm uppercase text-slate-accessible">
                Razorpay Order
              </span>
              <span className="font-medium tabular-nums text-midnight-navy">
                {registration.payment?.razorpayOrderId ?? 'order_sim_placeholder'}
              </span>
            </div>
            <div className="flex justify-between gap-2 border-b border-border-hairline pb-1.5">
              <span className="font-label text-label-sm uppercase text-slate-accessible">
                Amount Paid
              </span>
              <span className="font-medium tabular-nums text-midnight-navy">
                {amountDisplay}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="font-label text-label-sm uppercase text-slate-accessible">
                Verification
              </span>
              <span className="tabular-nums text-navy-70">
                {registration.emailVerifiedAt
                  ? 'Email OTP Verified'
                  : 'Pending OTP'}
              </span>
            </div>
          </div>
        ) : null}

        {activeTab === 'schedule' ? (
          <div className="flex w-full flex-col gap-3 rounded-sm border border-border-hairline bg-light-surface p-gutter-md">
            <div className="border-b border-border-hairline pb-2">
              <p className="font-label text-label-sm tabular-nums text-navy-70">
                [Day 01 • 08:00 — 09:00 IST]
              </p>
              <p className="font-title text-title-md text-midnight-navy">
                QR Check-In &amp; Opening Ceremony
              </p>
            </div>
            <div className="border-b border-border-hairline pb-2">
              <p className="font-label text-label-sm tabular-nums text-navy-70">
                [Day 01 • 10:30 — 13:00 IST]
              </p>
              <p className="font-title text-title-md text-midnight-navy">
                Committee Session I — [Committee Chambers]
              </p>
            </div>
            <Link
              to="/schedule"
              className="self-start font-label text-label-sm uppercase text-midnight-navy underline hover:text-navy-70"
            >
              View Full 2-Day Schedule →
            </Link>
          </div>
        ) : null}
      </div>

      {/* Bottom QR Code & Clickable Payment Verified Pill */}
      <div className="relative z-10 flex w-full flex-col items-center gap-2 pt-1 pb-1">
        <button
          type="button"
          onClick={handleCopyToken}
          aria-label="Copy Opaque QR Pass Token"
          className="rounded-xl border-2 border-antique-gold bg-pure-white p-2 shadow-sm transition-colors hover:bg-ice-blue/30"
        >
          <svg
            className="h-16 w-16 text-midnight-navy sm:h-20 sm:w-20"
            viewBox="0 0 29 29"
            fill="currentColor"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path d="M1 1h7v7H1V1zm1 1v5h5V2H2zm1 1h3v3H3V3zm18-2h7v7h-7V1zm1 1v5h5V2h-5zm1 1h3v3h-3V3zM1 21h7v7H1v-7zm1 1v5h5v-5H2zm1 1h3v3H3v-3z" />
            <path d="M10 1h2v2h-2V1zm4 0h3v1h-3V1zm-4 3h1v2h-1V4zm2 1h2v2h-2V5zm3-1h2v2h-2V4zm3 1h1v3h-1V5zM9 8h2v2H9V8zm3 0h2v1h-2V8zm3 1h2v2h-2V9zm3-1h2v2h-2V8zM1 10h2v2H1v-2zm3 1h2v2H4v-2zm3-1h2v3H7v-3zm3 2h2v2h-2v-2zm3-1h2v2h-2v-2zm3 1h2v2h-2v-2zm3-1h2v3h-2v-3zm3 0h3v2h-3v-2zm3 2h2v2h-2v-2zM2 14h2v2H2v-2zm3 1h2v2H5v-2zm4 0h3v2H9v-2zm4-1h2v3h-2v-3zm3 2h2v2h-2v-2zm3-1h2v2h-2v-2zm3 1h3v2h-3v-2zm4-1h2v3h-2v-3zM1 17h3v2H1v-2zm4 1h2v2H5v-2zm3-1h2v2H8v-2zm3 1h3v2h-3v-2zm4-1h2v2h-2v-2zm3 1h2v2h-2v-2zm3-1h2v3h-2v-3zm3 1h2v2h-2v-2zM10 21h2v2h-2v-2zm3 1h2v2h-2v-2zm3-1h2v3h-2v-3zm3 1h2v2h-2v-2zm3-1h3v2h-3v-2zm4 1h2v2h-2v-2zM10 25h3v3h-3v-3zm4 1h2v2h-2v-2zm3-1h2v3h-2v-3zm3 1h2v2h-2v-2zm3-1h2v3h-2v-3zm3 1h2v2h-2v-2z" />
          </svg>
        </button>

        <span
          className={`text-center font-body text-label-sm ${
            copiedToken ? 'text-success' : 'text-slate-accessible'
          }`}
        >
          {copiedToken
            ? `Token copied: ${opaqueToken}`
            : 'Tap QR to copy pass token'}
        </span>

        <button
          type="button"
          onClick={() => setActiveTab('settlement')}
          className="inline-flex items-center gap-2 rounded-full border border-antique-gold bg-pure-white px-4 py-1.5 font-label text-label-sm uppercase text-midnight-navy transition-colors hover:bg-ice-blue/40"
        >
          <span
            className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-midnight-navy text-pure-white"
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-[12px]">check</span>
          </span>
          <span className="font-semibold tracking-wider">
            {registration.payment?.status === 'CAPTURED'
              ? 'Payment Verified'
              : `Payment: ${registration.payment?.status ?? 'Pending'}`}
          </span>
        </button>

        <div className="flex w-full items-center justify-center gap-2.5 px-4 pt-1">
          <span className="h-px max-w-10 flex-1 bg-antique-gold/70" />
          <span className="font-label text-label-sm uppercase tracking-widest text-midnight-navy">
            Diplomacy • Dialogue • Unity
          </span>
          <span className="h-px max-w-10 flex-1 bg-antique-gold/70" />
        </div>
      </div>
      </article>
    </HoloCard>
  );
}
