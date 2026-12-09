import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  animate,
  EASE_EDITORIAL,
  prefersReducedMotion,
  stagger,
  useHeroEntrance,
} from '@/animations/motion';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatPaiseToINR } from '@/lib/format';
import { SEED_COMMITTEES } from '@/services/seedData';
import { getPublishedEvents } from '@/services/public-data';
import type { CommitteeCategory } from '@/types';

type FilterValue = 'ALL' | CommitteeCategory;

// Shows published database events when present, otherwise keeps the design samples visible.
export function EventsPage() {
  useDocumentTitle('Committees & Mandates');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const detailImgRef = useRef<HTMLImageElement | null>(null);
  const floatWrapRef = useRef<HTMLDivElement | null>(null);

  const [filter, setFilter] = useState<FilterValue>('ALL');
  const [selectedId, setSelectedId] = useState(SEED_COMMITTEES[0].id);
  const [hoverPreviewSrc, setHoverPreviewSrc] = useState<string | null>(null);
  const [committees, setCommittees] = useState(SEED_COMMITTEES);

  useHeroEntrance(rootRef, '.hero-stagger');

  useEffect(() => {
    // Retain the sample list on an empty database or network error so the page remains usable.
    let active = true;
    void getPublishedEvents()
      .then((rows) => {
        if (active && rows.length > 0) {
          setCommittees(rows);
          setSelectedId(rows[0].id);
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to load committees from Supabase; using sample content.', error);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredCommittees =
    filter === 'ALL'
      ? committees
      : committees.filter((c) => c.category === filter);

  const selectedCommittee =
    filteredCommittees.find((c) => c.id === selectedId) ??
    filteredCommittees[0] ??
    committees[0];

  useEffect(() => {
    if (prefersReducedMotion() || !rootRef.current) return;
    const cards = rootRef.current.querySelectorAll('.committee-card');
    if (cards.length === 0) return;
    const anim = animate(cards, {
      translateY: [20, 0],
      opacity: [0, 1],
      duration: 460,
      delay: stagger(65),
      ease: EASE_EDITORIAL,
    });
    return () => {
      anim.revert();
    };
  }, [filter]);

  useEffect(() => {
    if (prefersReducedMotion() || !detailImgRef.current) return;
    const anim = animate(detailImgRef.current, {
      opacity: [0.6, 1],
      scale: [1.03, 1],
      duration: 440,
      ease: EASE_EDITORIAL,
    });
    return () => {
      anim.revert();
    };
  }, [selectedCommittee.id]);

  const counts = {
    ALL: committees.length,
    UN: committees.filter((c) => c.category === 'UN').length,
    CRISIS: committees.filter((c) => c.category === 'CRISIS').length,
    NATIONAL: committees.filter((c) => c.category === 'NATIONAL').length,
  };

  const filterTabs: Array<{ value: FilterValue; label: string }> = [
    { value: 'ALL', label: `All Councils (${counts.ALL})` },
    { value: 'UN', label: `UN Organs (${counts.UN})` },
    { value: 'CRISIS', label: `Specialized & Crisis (${counts.CRISIS})` },
    { value: 'NATIONAL', label: `National (${counts.NATIONAL})` },
  ];

  const isFinePointer =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

  const handleListMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!isFinePointer || prefersReducedMotion() || !floatWrapRef.current) {
      return;
    }
    floatWrapRef.current.style.transform = `translate3d(${event.clientX + 20}px,${event.clientY - 56}px,0)`;
  };

  const feeDisplay =
    selectedCommittee.feePaise !== null
      ? formatPaiseToINR(selectedCommittee.feePaise)
      : 'Fee to be announced';

  return (
    <div ref={rootRef}>
      {/* Editorial Page Header */}
      <section className="border-b border-antique-gold/40 bg-midnight-navy text-pure-white">
        <div className="mx-auto grid max-w-[1360px] grid-cols-12 items-end gap-gutter-xl px-gutter-md py-section lg:px-gutter-lg">
          <div className="col-span-12 flex flex-col gap-gutter-md lg:col-span-8">
            <span className="hero-stagger font-label text-label-md uppercase text-antique-gold">
              Inaugural Edition • Council Directory
            </span>
            <h1 className="hero-stagger font-display text-display-lg text-balance uppercase text-pure-white">
              Committees &amp; Mandates
            </h1>
            <p className="hero-stagger max-w-prose font-body text-body-lg text-pretty text-ice-blue">
              Inspect committee mandates, rules of procedure, seat availability,
              and delegate fees before selecting your council during
              registration.
            </p>
          </div>
          <div className="hero-stagger col-span-12 flex lg:col-span-4 lg:justify-end">
            <div className="flex flex-col gap-1 rounded-sm border border-antique-gold/40 bg-navy-80 p-gutter-lg">
              <span className="font-label text-label-sm uppercase text-antique-gold">
                Allotment Policy
              </span>
              <span className="font-body text-body-md text-pure-white">
                Individual Delegate Registrations Only
              </span>
              <span className="font-label text-label-sm text-ice-blue">
                Registration status and seat limits enforced by the server
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Directory & Split Detail Inspector */}
      <section
        id="directory"
        className="mx-auto flex max-w-[1360px] flex-col gap-gutter-xl px-gutter-md py-section lg:px-gutter-lg"
      >
        {/* Category Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-border-hairline pb-gutter-md">
          <div
            className="flex flex-wrap items-center gap-gutter-sm"
            role="tablist"
            aria-label="Filter committees by organ type"
          >
            {filterTabs.map((tab) => {
              const active = filter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.value)}
                  className={`rounded-sm border px-gutter-md py-2 font-label text-label-md uppercase transition-colors ${
                    active
                      ? 'border-midnight-navy bg-midnight-navy text-pure-white'
                      : 'border-border-hairline bg-pure-white text-navy-70 hover:border-antique-gold'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <span className="font-label text-label-md uppercase tabular-nums text-slate-accessible">
            Showing {filteredCommittees.length} Council
            {filteredCommittees.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="grid grid-cols-12 items-start gap-gutter-xl">
          {/* Left 7 cols: Committee Cards */}
          <div
            onMouseMove={handleListMouseMove}
            onMouseLeave={() => setHoverPreviewSrc(null)}
            className="col-span-12 flex flex-col gap-gutter-lg lg:col-span-7"
          >
            {filteredCommittees.map((committee) => {
              const isSelected = committee.id === selectedCommittee.id;
              return (
                <article
                  key={committee.id}
                  onClick={() => setSelectedId(committee.id)}
                  onMouseEnter={() => setHoverPreviewSrc(committee.bannerImageUrl)}
                  className={`committee-card flex cursor-pointer flex-col gap-gutter-md rounded-sm bg-pure-white p-gutter-lg transition-colors duration-180 ${
                    isSelected
                      ? 'border-2 border-midnight-navy'
                      : 'border border-border-hairline hover:border-antique-gold'
                  }`}
                >
                  <div className="flex items-start justify-between gap-gutter-md">
                    <div className="flex flex-col gap-1">
                  {(committee.categoryLabel || committee.delegationFormat) ? (
                    <span className="font-label text-label-sm uppercase text-navy-70">
                      {[committee.categoryLabel, committee.delegationFormat].filter(Boolean).join(' • ')}
                    </span>
                  ) : null}
                      <h2 className="font-headline text-headline-md text-midnight-navy">
                        {committee.title}
                      </h2>
                    </div>
                    <span className="shrink-0 rounded-sm bg-ice-blue px-2.5 py-1 font-label text-label-md uppercase tabular-nums text-midnight-navy">
                      {committee.capacity == null ? 'No seat limit' : `${committee.capacity} seat capacity`}
                    </span>
                  </div>

                  <p className="font-body text-body-md text-pretty text-light-on-surface-variant">
                    {committee.agenda}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-gutter-md border-t border-border-hairline pt-gutter-sm">
                    <span className="font-label text-label-md tabular-nums text-midnight-navy">
                      Fee:{' '}
                      {committee.feePaise !== null
                        ? formatPaiseToINR(committee.feePaise)
                        : 'Fee to be announced'}{' '}
                      • Rules: {committee.rulesOfProcedure}
                    </span>
                    <Link
                      to={`/events/${committee.slug}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 font-label text-label-md uppercase text-navy-70 hover:text-midnight-navy"
                    >
                      <span>Inspect Mandate</span>
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        arrow_forward
                      </span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Right 5 cols: Sticky Council Detail Inspector */}
          <aside className="col-span-12 overflow-hidden rounded-sm border border-antique-gold/50 bg-midnight-navy text-pure-white lg:sticky lg:top-28 lg:col-span-5">
            <div className="relative h-56 overflow-hidden border-b border-antique-gold/40">
              <img
                ref={detailImgRef}
                src={selectedCommittee.bannerImageUrl}
                alt={`${selectedCommittee.title} chamber preview`}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-midnight-navy/35" />
              {(selectedCommittee.categoryLabel) ? (
                <span className="absolute bottom-4 left-4 border border-antique-gold/60 bg-midnight-navy/90 px-3 py-1 font-label text-label-sm uppercase text-antique-gold">
                  {selectedCommittee.categoryLabel} • Active Selection
                </span>
              ) : null}
            </div>

            <div className="flex flex-col gap-gutter-md p-gutter-xl">
              <h3 className="font-headline text-headline-lg text-pure-white">
                {selectedCommittee.title}
              </h3>
              <p className="font-body text-body-md text-pretty text-ice-blue">
                {selectedCommittee.agenda}
              </p>

              <div className="grid grid-cols-2 gap-gutter-md border-y border-antique-gold/30 py-gutter-md">
                <div>
                  <span className="block font-label text-label-sm uppercase text-antique-gold">
                    Available Seats
                  </span>
                  <span className="font-headline text-title-lg tabular-nums text-pure-white">
                    {selectedCommittee.capacity == null ? 'No limit' : `${selectedCommittee.capacity} seats`}
                  </span>
                </div>
                <div>
                  <span className="block font-label text-label-sm uppercase text-antique-gold">
                    Delegate Fee
                  </span>
                  <span className="font-headline text-title-lg tabular-nums text-pure-white">
                    {feeDisplay}
                  </span>
                </div>
                <div>
                  <span className="block font-label text-label-sm uppercase text-antique-gold">
                    Procedure
                  </span>
                  <span className="font-body text-body-md text-ice-blue">
                    {selectedCommittee.rulesOfProcedure}
                  </span>
                </div>
                <div>
                  <span className="block font-label text-label-sm uppercase text-antique-gold">
                    Executive Board
                  </span>
                  <span className="font-body text-body-md text-ice-blue">
                    {selectedCommittee.executiveBoard}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                <Link
                  to={`/register?committee=${encodeURIComponent(selectedCommittee.slug)}`}
                  data-component-type="button"
                  className="inline-flex w-full items-center justify-center gap-gutter-sm rounded-sm border border-antique-gold bg-antique-gold px-gutter-xl py-3.5 text-midnight-navy transition-colors hover:bg-gold-tint"
                >
                  <span className="font-label text-label-lg uppercase">
                    Register for This Council
                  </span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </Link>
                <span className="text-center font-label text-label-sm text-ice-blue">
                  Background guide dossier unlocked upon Email OTP verification.
                </span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {isFinePointer && hoverPreviewSrc ? (
        <div
          ref={floatWrapRef}
          className="pointer-events-none fixed top-0 left-0 z-50 hidden h-36 w-56 overflow-hidden rounded-sm border border-antique-gold lg:block"
        >
          <img src={hoverPreviewSrc} alt="" className="h-full w-full object-cover" />
        </div>
      ) : null}
    </div>
  );
}
