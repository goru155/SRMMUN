import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { CommitteeItem } from '@/types';

export interface CouncilFlipCardProps {
  committee: CommitteeItem;
  index: number;
}

/**
 * Interactive FlipCard (React Bits FlipCard pattern) for SRMMUN councils.
 * Supports click/tap and keyboard toggling (Enter / Space) independently of
 * any parent ScrollStack transforms.
 */
export function CouncilFlipCard({ committee, index }: CouncilFlipCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const num = String(index + 1).padStart(2, '0');

  const toggleFlip = () => {
    setIsFlipped((prev) => !prev);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleFlip();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={isFlipped}
      aria-label={`${committee.title}. ${
        isFlipped ? 'Showing council briefing. Activate to return to cover.' : 'Activate to flip for council briefing.'
      }`}
      onClick={toggleFlip}
      onKeyDown={handleKeyDown}
      className="council-flip-perspective group mx-auto w-full max-w-4xl cursor-pointer select-none focus:outline-none"
    >
      <div className={`council-flip-inner${isFlipped ? ' is-flipped' : ''}`}>
        {/* FRONT: Council Image + Council Name */}
        <div
          aria-hidden={isFlipped}
          className="council-flip-face council-flip-front overflow-hidden rounded-sm border border-antique-gold/55 bg-navy-80 shadow-[0_24px_60px_rgba(3,12,24,0.45)]"
        >
          <img
            src={committee.bannerImageUrl}
            alt={committee.title}
            loading="lazy"
            className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-midnight-navy via-midnight-navy/55 to-midnight-navy/20"
            aria-hidden="true"
          />

          <div className="relative z-10 flex h-full flex-col justify-between p-gutter-lg sm:p-gutter-xl">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="rounded-sm border border-antique-gold/70 bg-midnight-navy/85 px-2.5 py-1 font-label text-label-sm tabular-nums text-antique-gold">
                  {num}
                </span>
                <span className="rounded-sm border border-ice-blue/25 bg-midnight-navy/75 px-2.5 py-1 font-label text-label-sm uppercase text-ice-blue">
                  {committee.categoryLabel}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-antique-gold/45 bg-midnight-navy/80 px-3 py-1 font-label text-label-sm uppercase text-antique-gold">
                <span className="material-symbols-outlined text-base" aria-hidden="true">
                  flip
                </span>
                <span>Tap to Flip</span>
              </span>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase text-antique-gold">
                {committee.delegationFormat}
              </span>
              <h3 className="font-headline text-headline-lg text-pure-white sm:text-display-md">
                {committee.title}
              </h3>
            </div>
          </div>
        </div>

        {/* BACK: Short Description + Mandate & Registration Links */}
        <div
          aria-hidden={!isFlipped}
          className="council-flip-face council-flip-back flex flex-col justify-between rounded-sm border border-antique-gold bg-midnight-navy p-gutter-lg text-pure-white shadow-[0_24px_60px_rgba(3,12,24,0.5)] sm:p-gutter-xl"
        >
          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-antique-gold/30 pb-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="font-label text-label-md tabular-nums text-antique-gold">
                  {num}
                </span>
                <span className="h-px w-6 bg-antique-gold/60" aria-hidden="true" />
                <span className="font-label text-label-sm uppercase text-ice-blue">
                  {committee.categoryLabel} • {committee.rulesOfProcedure}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 font-label text-label-sm uppercase text-antique-gold">
                <span className="material-symbols-outlined text-base" aria-hidden="true">
                  flip_to_front
                </span>
                <span>Front</span>
              </span>
            </div>

            <h3 className="font-headline text-headline-md text-antique-gold sm:text-headline-lg">
              {committee.title}
            </h3>

            <p className="max-w-prose font-body text-body-md text-pure-white sm:text-body-lg">
              {committee.shortDescription}
            </p>

            <p className="font-body text-body-md text-ice-blue/90">
              {committee.agenda}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-md border-t border-antique-gold/30 pt-gutter-md">
            <span className="font-label text-label-sm uppercase text-ice-blue/80">
              {committee.backgroundGuideLabel}
            </span>
            <div className="flex flex-wrap items-center gap-gutter-md">
              <Link
                to={`/events/${committee.slug}`}
                tabIndex={isFlipped ? 0 : -1}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 rounded-sm border border-antique-gold/60 px-4 py-2 font-label text-label-sm uppercase text-ice-blue transition-colors hover:border-antique-gold hover:text-antique-gold"
              >
                <span>Committee Mandate</span>
                <span className="material-symbols-outlined text-sm" aria-hidden="true">
                  north_east
                </span>
              </Link>
              <Link
                to="/register"
                tabIndex={isFlipped ? 0 : -1}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 rounded-sm border border-antique-gold bg-antique-gold px-4 py-2 font-label text-label-sm uppercase text-midnight-navy transition-colors hover:bg-gold-tint"
              >
                <span>Apply Now</span>
                <span className="material-symbols-outlined text-sm" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
