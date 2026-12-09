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
import { SEED_SITE_SETTINGS, SEED_SPONSORS } from '@/services/seedData';
import { getActiveSponsors } from '@/services/public-data';
import type { SponsorItem } from '@/types';

// Lists active sponsors from Supabase, while keeping sample cards for an empty project.
export function SponsorsPage() {
  useDocumentTitle('Sponsors & Partners');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [logoError, setLogoError] = useState(false);
  const [sponsors, setSponsors] = useState<SponsorItem[]>(SEED_SPONSORS);

  useEffect(() => {
    // Inactive database entries are filtered by the public query and never shown here.
    let active = true;
    void getActiveSponsors()
      .then((rows) => {
        if (active && rows.length > 0) setSponsors(rows);
      })
      .catch((error: unknown) => {
        console.error('Unable to load sponsors from Supabase; using sample content.', error);
      });
    return () => {
      active = false;
    };
  }, []);

  useHeroEntrance(rootRef, '.hero-stagger');

  useEffect(() => {
    if (prefersReducedMotion() || !rootRef.current) return;
    const cards = rootRef.current.querySelectorAll('.sponsor-card');
    if (cards.length === 0) return;
    const anim = animate(cards, {
      translateY: [16, 0],
      opacity: [0, 1],
      duration: 520,
      delay: stagger(70, { start: 160 }),
      ease: EASE_EDITORIAL,
    });
    return () => {
      anim.revert();
    };
  }, []);

  const titleSponsors = sponsors.filter((s) => s.tier === 'TITLE');
  const associateSponsors = sponsors.filter((s) => s.tier === 'ASSOCIATE');

  return (
    <div ref={rootRef}>
      <section className="border-b border-antique-gold/40 bg-midnight-navy text-pure-white">
        <div className="mx-auto grid max-w-[1360px] grid-cols-12 items-end gap-gutter-xl px-gutter-md py-section lg:px-gutter-lg">
          <div className="col-span-12 flex flex-col gap-gutter-md lg:col-span-8">
            <span className="hero-stagger font-label text-label-md uppercase text-antique-gold">
              Institutional &amp; Corporate Alliances
            </span>
            <h1 className="hero-stagger font-display text-display-lg text-balance uppercase text-pure-white">
              Sponsors &amp; Partners
            </h1>
            <p className="hero-stagger max-w-prose font-body text-body-lg text-pretty text-ice-blue">
              Partner with the inaugural edition of SRMMUN at{' '}
              {SEED_SITE_SETTINGS.hostInstitution} to support academic diplomacy
              and delegate excellence.
            </p>
          </div>
          <div className="hero-stagger col-span-12 flex lg:col-span-4 lg:justify-end">
            <Link
              to="/contact?topic=Sponsorship+%26+Partnerships"
              className="rounded-sm bg-antique-gold px-gutter-xl py-3.5 font-label text-label-lg uppercase text-midnight-navy transition-colors hover:bg-gold-tint"
            >
              Sponsorship Enquiry →
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto flex max-w-[1360px] flex-col gap-section px-gutter-md py-section lg:px-gutter-lg">
        {/* Title & Institutional Partners */}
        <div className="flex flex-col gap-gutter-md">
          <span className="font-label text-label-md uppercase text-navy-70">
            Title &amp; Institutional Partners
          </span>
          <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2">
            {titleSponsors.map((sponsor) => (
              <article
                key={sponsor.id}
                className="sponsor-card flex items-center justify-between gap-gutter-md rounded-sm border border-border-hairline bg-pure-white p-gutter-xl transition-colors duration-180 hover:border-antique-gold"
              >
                <div>
                  <span className="font-label text-label-sm uppercase text-navy-70">
                    {sponsor.tierLabel}
                  </span>
                  <h2 className="font-headline text-headline-md text-midnight-navy">
                    {sponsor.name}
                  </h2>
                </div>
                {sponsor.logoUrl && !logoError ? (
                  <div className="shrink-0 rounded-sm border border-border-hairline bg-pure-white p-1">
                    <img
                      src={sponsor.logoUrl}
                      alt={`${sponsor.name} Logo`}
                      onError={() => setLogoError(true)}
                      className="h-14 w-14 object-contain"
                    />
                  </div>
                ) : (
                  <span className="rounded-sm bg-ice-blue px-3 py-1 font-label text-label-sm uppercase text-midnight-navy">
                    {sponsor.statusLabel ?? 'Partner'}
                  </span>
                )}
              </article>
            ))}
          </div>
        </div>

        {/* Associate & Hospitality Tiers */}
        <div className="flex flex-col gap-gutter-md">
          <span className="font-label text-label-md uppercase text-navy-70">
            Associate &amp; Hospitality Tiers
          </span>
          <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-3">
            {associateSponsors.map((sponsor) => (
              <article
                key={sponsor.id}
                className="sponsor-card flex flex-col gap-1 rounded-sm border border-border-hairline bg-pure-white p-gutter-lg transition-colors duration-180 hover:border-antique-gold"
              >
                <span className="font-label text-label-sm uppercase text-navy-70">
                  {sponsor.tierLabel}
                </span>
                <h3 className="font-headline text-title-lg text-midnight-navy">
                  {sponsor.name}
                </h3>
              </article>
            ))}
          </div>
        </div>

        {/* Non-intrusive Sponsor & Campaign Placement Note */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md rounded-sm border border-border-hairline bg-ice-blue/40 p-gutter-xl">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm uppercase text-navy-70">
              Promotional Placements
            </span>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Approved partner banners and campaign links are managed dynamically
              through the Admin Dashboard without interfering with registration.
            </p>
          </div>
          <Link
            to="/contact?topic=Sponsorship+%26+Partnerships"
            className="border-b border-antique-gold pb-0.5 font-label text-label-md uppercase text-midnight-navy hover:text-navy-70"
          >
            Request Prospectus →
          </Link>
        </div>
      </section>
    </div>
  );
}
