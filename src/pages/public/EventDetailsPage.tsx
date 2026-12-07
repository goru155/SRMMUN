import { Link, useParams } from 'react-router-dom';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatPaiseToINR } from '@/lib/format';
import { SEED_COMMITTEES, SEED_SITE_SETTINGS } from '@/services/seedData';

export function EventDetailsPage() {
  const { slug } = useParams<{ slug: string }>();

  const committee =
    SEED_COMMITTEES.find((c) => c.slug === slug || c.id === slug) ??
    SEED_COMMITTEES[0];

  useDocumentTitle(committee.title);

  const feeDisplay =
    committee.feePaise !== null
      ? formatPaiseToINR(committee.feePaise)
      : 'INR [Placeholder]';

  return (
    <div>
      <section className="border-b border-antique-gold/40 bg-midnight-navy text-pure-white">
        <div className="mx-auto max-w-[1360px] px-gutter-md py-section lg:px-gutter-lg">
          <Link
            to="/events"
            className="inline-flex items-center gap-1 font-label text-label-md uppercase text-antique-gold hover:text-gold-tint"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span>All Committees</span>
          </Link>

          <div className="mt-gutter-lg grid grid-cols-12 items-end gap-gutter-xl">
            <div className="col-span-12 flex flex-col gap-gutter-md lg:col-span-8">
              <span className="font-label text-label-md uppercase text-antique-gold">
                {committee.categoryLabel} • {committee.delegationFormat}
              </span>
              <h1 className="font-display text-display-md text-balance uppercase text-pure-white lg:text-display-lg">
                {committee.title}
              </h1>
              <p className="max-w-prose font-body text-body-lg text-ice-blue">
                {committee.agenda}
              </p>
            </div>
            <div className="col-span-12 flex lg:col-span-4 lg:justify-end">
              <Link
                to={`/register?committee=${encodeURIComponent(committee.slug)}`}
                data-component-type="button"
                className="inline-flex w-full items-center justify-center gap-gutter-sm rounded-sm border border-antique-gold bg-antique-gold px-gutter-xl py-3.5 text-midnight-navy transition-colors hover:bg-gold-tint lg:w-auto"
              >
                <span className="font-label text-label-lg uppercase">
                  Register for Council
                </span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1360px] grid-cols-12 gap-gutter-xl px-gutter-md py-section lg:px-gutter-lg">
        <div className="col-span-12 flex flex-col gap-gutter-lg lg:col-span-7">
          <div className="overflow-hidden rounded-sm border border-border-hairline bg-pure-white p-gutter-sm">
            <img
              src={committee.bannerImageUrl}
              alt={committee.title}
              className="h-64 w-full object-cover lg:h-80"
            />
          </div>

          <div className="flex flex-col gap-gutter-md rounded-sm border border-border-hairline bg-pure-white p-gutter-xl">
            <span className="font-label text-label-sm uppercase text-navy-70">
              Council Mandate &amp; Rules
            </span>
            <h2 className="font-headline text-headline-lg text-midnight-navy">
              Briefing Overview
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {committee.shortDescription}
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant">
              All participants must register individually, verify their email
              address via 6-digit Email OTP, and complete fee settlement prior to
              receiving an opaque QR entry pass.
            </p>
          </div>
        </div>

        <aside className="col-span-12 flex flex-col gap-gutter-lg lg:col-span-5">
          <div className="flex flex-col gap-gutter-md rounded-sm border border-border-hairline bg-pure-white p-gutter-xl">
            <span className="font-label text-label-sm uppercase text-navy-70">
              Specifications
            </span>
            <dl className="divide-y divide-border-hairline border-y border-border-hairline">
              <div className="flex justify-between py-3">
                <dt className="font-label text-label-md uppercase text-slate-accessible">
                  Delegate Fee
                </dt>
                <dd className="font-title text-title-md tabular-nums text-midnight-navy">
                  {feeDisplay}
                </dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="font-label text-label-md uppercase text-slate-accessible">
                  Availability
                </dt>
                <dd className="font-title text-title-md tabular-nums text-midnight-navy">
                  {committee.remainingSpots} / {committee.capacity} Seats
                </dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="font-label text-label-md uppercase text-slate-accessible">
                  Procedure
                </dt>
                <dd className="font-body text-body-md text-midnight-navy">
                  {committee.rulesOfProcedure}
                </dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="font-label text-label-md uppercase text-slate-accessible">
                  Executive Board
                </dt>
                <dd className="font-body text-body-md text-midnight-navy">
                  {committee.executiveBoard}
                </dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="font-label text-label-md uppercase text-slate-accessible">
                  Venue
                </dt>
                <dd className="font-body text-body-md text-midnight-navy">
                  {SEED_SITE_SETTINGS.hostInstitution}
                </dd>
              </div>
            </dl>
            <Link
              to="/schedule"
              className="font-label text-label-md uppercase text-navy-70 hover:text-midnight-navy"
            >
              View Conference Schedule →
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}
