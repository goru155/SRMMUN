import { useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { createScope } from 'animejs';
import {
  animate,
  EASE_EDITORIAL,
  prefersReducedMotion,
  stagger,
} from '@/animations/motion';
import { DiplomaticScene } from '@/components/home/DiplomaticScene';
import { ParticipantPassPreview } from '@/components/home/ParticipantPassPreview';
import type { MainLayoutOutletContext } from '@/components/layout/MainLayout';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import {
  BRAND_ASSETS,
  SEED_COMMITTEES,
  SEED_CONFERENCE_PILLARS,
  SEED_JOURNEY_STEPS,
  SEED_SCHEDULE_SESSIONS,
  SEED_SECRETARIAT,
  SEED_SITE_SETTINGS,
  SEED_SPONSORS,
} from '@/services/seedData';
import { getActiveSponsors, getPublicSchedule, getPublishedEvents, getSiteSettings } from '@/services/public-data';
import type { CommitteeItem, ScheduleSession, SiteSettings, SponsorItem } from '@/types';

export function HomePage() {
  useDocumentTitle('Where Diplomacy Meets Ideas | SRMIST Delhi-NCR');
  const aboutHeadline = 'A Forum Built for Deliberate Statesmanship.';
  const outletContext = useOutletContext<MainLayoutOutletContext | null>();
  const homeRevealed = outletContext?.homeRevealed ?? true;

  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const heroBgRef = useRef<HTMLImageElement | null>(null);
  const previewImgRef = useRef<HTMLImageElement | null>(null);
  const schedulePanelRef = useRef<HTMLDivElement | null>(null);
  const floatWrapRef = useRef<HTMLDivElement | null>(null);

  const [selectedCommitteeId, setSelectedCommitteeId] = useState(
    SEED_COMMITTEES[0].id,
  );
  const [activeScheduleDay, setActiveScheduleDay] = useState<1 | 2>(1);
  const [hoverPreviewSrc, setHoverPreviewSrc] = useState<string | null>(null);
  const [crestError, setCrestError] = useState(false);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(SEED_SITE_SETTINGS);
  const [committees, setCommittees] = useState<CommitteeItem[]>(SEED_COMMITTEES);
  const [scheduleSessions, setScheduleSessions] = useState<ScheduleSession[]>(SEED_SCHEDULE_SESSIONS);
  const [sponsors, setSponsors] = useState<SponsorItem[]>(SEED_SPONSORS);

  useEffect(() => {
    // Load each public data group independently; one failed query should not discard the others.
    // Seed content remains in state unless Supabase returns actual rows.
    let active = true;
    void Promise.allSettled([
      getSiteSettings(),
      getPublishedEvents(),
      getPublicSchedule(),
      getActiveSponsors(),
    ]).then(([settingsResult, eventsResult, scheduleResult, sponsorsResult]) => {
      if (!active) return;
      if (settingsResult.status === 'fulfilled') {
        const live = settingsResult.value;
        // Some settings start blank in a new database; fill those fields from sample content.
        setSiteSettings({
          ...SEED_SITE_SETTINGS,
          ...live,
          hostInstitution: live.hostInstitution || SEED_SITE_SETTINGS.hostInstitution,
          campusAddress: live.campusAddress || SEED_SITE_SETTINGS.campusAddress,
          editionLabel: live.editionLabel || SEED_SITE_SETTINGS.editionLabel,
          tagline: live.tagline || SEED_SITE_SETTINGS.tagline,
          datesLabel: live.datesLabel || SEED_SITE_SETTINGS.datesLabel,
          venue: live.venue || SEED_SITE_SETTINGS.venue,
          contactEmail: live.contactEmail || SEED_SITE_SETTINGS.contactEmail,
          contactPhone: live.contactPhone || SEED_SITE_SETTINGS.contactPhone,
          socialLinks: Object.keys(live.socialLinks).length ? live.socialLinks : SEED_SITE_SETTINGS.socialLinks,
        });
      } else {
        console.error('Unable to load site settings from Supabase; using sample content.', settingsResult.reason);
      }
      if (eventsResult.status === 'fulfilled' && eventsResult.value.length) setCommittees(eventsResult.value);
      else if (eventsResult.status === 'rejected') console.error('Unable to load events from Supabase; using sample content.', eventsResult.reason);
      if (scheduleResult.status === 'fulfilled' && scheduleResult.value.length) setScheduleSessions(scheduleResult.value);
      else if (scheduleResult.status === 'rejected') console.error('Unable to load schedule from Supabase; using sample content.', scheduleResult.reason);
      if (sponsorsResult.status === 'fulfilled' && sponsorsResult.value.length) setSponsors(sponsorsResult.value);
      else if (sponsorsResult.status === 'rejected') console.error('Unable to load sponsors from Supabase; using sample content.', sponsorsResult.reason);
    });
    return () => {
      active = false;
    };
  }, []);

  const selectedCommittee =
    committees.find((c) => c.id === selectedCommitteeId) ??
    committees[0];

  const schedulePreviewSessions = scheduleSessions.filter(
    (s) => s.dayNumber === activeScheduleDay,
  ).slice(0, 3);

  // Hero entrance triggered once the homepage is revealed
  useEffect(() => {
    const reduced = prefersReducedMotion();
    const container = rootRef.current;
    if (!homeRevealed || !container || reduced || !heroRef.current) return;
    if (heroRef.current.dataset.heroAnimated === '1') return;
    heroRef.current.dataset.heroAnimated = '1';

    const scope = createScope({ root: rootRef });
    scope.add(() => {
      const heroWords = container.querySelectorAll('#hero h1 .hero-word');
      if (heroWords.length > 0) {
        animate(heroWords, {
          translateY: [26, 0],
          opacity: [0.15, 1],
          duration: 750,
          delay: stagger(85, { start: 120 }),
          ease: EASE_EDITORIAL,
        });
      }

      if (heroBgRef.current) {
        animate(heroBgRef.current, {
          scale: [1.08, 1],
          duration: 900,
          ease: EASE_EDITORIAL,
        });
      }

      const heroItems = container.querySelectorAll('.hero-stagger');
      if (heroItems.length > 0) {
        animate(heroItems, {
          translateY: [20, 0],
          opacity: [0.4, 1],
          duration: 700,
          delay: stagger(95, { start: 180 }),
          ease: EASE_EDITORIAL,
        });
      }
    });

    return () => {
      scope.revert();
    };
  }, [homeRevealed]);

  // Passive scroll parallax + scroll-triggered section reveals
  useEffect(() => {
    const reduced = prefersReducedMotion();
    const container = rootRef.current;
    if (!container || reduced) return;

    const scope = createScope({ root: rootRef });

    // Subtle passive scroll parallax on hero background image
    let ticking = false;
    const handleScroll = () => {
      if (ticking || !heroBgRef.current || !heroRef.current) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        if (heroBgRef.current && heroRef.current) {
          const rect = heroRef.current.getBoundingClientRect();
          if (rect.bottom > 0) {
            const offset = Math.min(48, Math.max(0, -rect.top * 0.14));
            heroBgRef.current.style.transform = `translate3d(0,${offset}px,0) scale(1.02)`;
          }
        }
        ticking = false;
      });
    };
    window.addEventListener('scroll', handleScroll, { passive: true });

    // Viewport-triggered section choreography
    let observer: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const sec = entry.target as HTMLElement;
            if (sec.dataset.animated === '1') return;
            sec.dataset.animated = '1';

            scope.add(() => {
              const wordHeadings =
                sec.querySelectorAll<HTMLElement>('.home-word-heading');
              if (wordHeadings.length > 0) {
                const words = Array.from(
                  wordHeadings,
                  (heading) => heading.children,
                ).flatMap((children) => Array.from(children));
                animate(words, {
                  translateY: [24, 0],
                  opacity: [0, 1],
                  duration: 620,
                  delay: stagger(45),
                  ease: EASE_EDITORIAL,
                });
              }

              const headings = sec.querySelectorAll(
                'h2:not(.home-word-heading), h3',
              );
              if (headings.length > 0) {
                animate(headings, {
                  translateY: [22, 0],
                  opacity: [0.3, 1],
                  duration: 700,
                  delay: stagger(80),
                  ease: EASE_EDITORIAL,
                });
              }

              const journeyCards = sec.querySelectorAll<HTMLElement>(
                '.journey-step-list > article',
              );
              if (journeyCards.length > 0) {
                animate(journeyCards, {
                  translateY: [18, 0],
                  scale: [0.985, 1],
                  opacity: [0, 1],
                  duration: 820,
                  delay: stagger(180, { start: 120 }),
                  ease: EASE_EDITORIAL,
                });
              }

              const cards =
                sec.id === 'delegate-journey'
                  ? []
                  : Array.from(
                      sec.querySelectorAll<HTMLElement>('article, .committee-row'),
                    );
              if (cards.length > 0) {
                animate(cards, {
                  translateY: [16, 0],
                  scale: [0.99, 1],
                  opacity: [0.45, 1],
                  duration: 700,
                  delay: stagger(110),
                  ease: EASE_EDITORIAL,
                });
              }

              const images =
                sec.querySelectorAll<HTMLImageElement>('[data-scroll-image]');
              if (images.length > 0) {
                animate(images, {
                  scale: [1.08, 1],
                  opacity: [0.55, 1],
                  duration: 760,
                  ease: EASE_EDITORIAL,
                });
              }

              const journeyLine =
                sec.querySelector<HTMLElement>('.journey-progress-line');
              if (journeyLine) {
                if (window.matchMedia('(max-width: 767px)').matches) {
                  animate(journeyLine, {
                    scaleY: [0, 1],
                    duration: 900,
                    ease: EASE_EDITORIAL,
                  });
                } else {
                  animate(journeyLine, {
                    scaleX: [0, 1],
                    duration: 900,
                    ease: EASE_EDITORIAL,
                  });
                }
              }
            });

            observer?.unobserve(sec);
          });
        },
        { threshold: 0.14 },
      );

      container
        .querySelectorAll('section:not(#hero)')
        .forEach((sec) => observer?.observe(sec));
    }

    return () => {
      window.removeEventListener('scroll', handleScroll);
      observer?.disconnect();
      scope.revert();
    };
  }, []);

  // Animate preview image when active committee changes
  useEffect(() => {
    if (prefersReducedMotion() || !previewImgRef.current) return;
    const anim = animate(previewImgRef.current, {
      opacity: [0.55, 1],
      scale: [1.03, 1],
      duration: 480,
      ease: EASE_EDITORIAL,
    });
    return () => {
      anim.revert();
    };
  }, [selectedCommitteeId]);

  // Animate schedule tab panel switch
  useEffect(() => {
    if (prefersReducedMotion() || !schedulePanelRef.current) return;
    const anim = animate(schedulePanelRef.current, {
      opacity: [0.4, 1],
      translateY: [12, 0],
      duration: 480,
      ease: EASE_EDITORIAL,
    });
    return () => {
      anim.revert();
    };
  }, [activeScheduleDay]);

  const isFinePointer =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

  const handleRowMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!isFinePointer || prefersReducedMotion() || !floatWrapRef.current) {
      return;
    }
    floatWrapRef.current.style.transform = `translate3d(${event.clientX + 20}px,${event.clientY - 56}px,0)`;
  };

  const handleJourneyCardMouseMove = (
    event: React.MouseEvent<HTMLElement>,
  ) => {
    if (!isFinePointer || prefersReducedMotion()) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const angle =
      (Math.atan2(event.clientY - centerY, event.clientX - centerX) * 180) /
        Math.PI +
      90;
    event.currentTarget.style.setProperty(
      '--journey-pointer-angle',
      `${angle}deg`,
    );
  };

  const resetJourneyCardPointer = (event: React.MouseEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty('--journey-pointer-angle', '0deg');
  };

  const heroTitleWords = siteSettings.tagline.split(/\s+/);

  return (
    <div ref={rootRef} className="relative">
      {/* Cinematic Photography-First Hero */}
      <section
        ref={heroRef}
        id="hero"
        className="relative overflow-hidden border-b border-antique-gold/50 bg-midnight-navy text-pure-white"
      >
        <div className="absolute inset-0">
          <img
            ref={heroBgRef}
            src={BRAND_ASSETS.heroHallUrl}
            alt="Delegates seated in the SRMMUN diplomatic assembly hall"
            onError={(event) => {
              event.currentTarget.style.display = 'none';
            }}
            className="hero-bg-img h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-midnight-navy/80" />
        </div>

        <DiplomaticScene rootRef={rootRef} />

        <div className="relative z-10 mx-auto grid max-w-[1360px] grid-cols-12 items-end gap-gutter-xl px-gutter-md py-section lg:px-gutter-lg lg:py-section-lg">
          <div className="col-span-12 flex flex-col gap-gutter-md lg:col-span-8 lg:gap-gutter-lg">
            <div className="hero-stagger flex flex-wrap items-center gap-gutter-sm lg:gap-gutter-md">
              <span className="rounded-sm border border-antique-gold/60 px-3 py-1 font-label text-label-sm uppercase text-antique-gold lg:text-label-md">
                {siteSettings.editionLabel}
              </span>
              <span className="font-label text-label-sm uppercase text-ice-blue lg:text-label-md">
                {siteSettings.datesLabel}
              </span>
              <span className="hidden text-antique-gold sm:inline" aria-hidden="true">
                •
              </span>
              <span className="font-label text-label-sm uppercase text-ice-blue lg:text-label-md">
                {siteSettings.hostInstitution} • {siteSettings.venue}
              </span>
            </div>

            <h1
              aria-label={siteSettings.tagline}
              className="font-display text-display-lg text-balance uppercase text-pure-white"
            >
              {heroTitleWords.map((word, idx) => (
                <span
                  key={`${word}-${idx}`}
                  className="hero-word inline-block"
                  aria-hidden="true"
                >
                  {word}
                  {idx < heroTitleWords.length - 1 ? '\u00A0' : ''}
                </span>
              ))}
            </h1>

            <p className="hero-stagger max-w-prose font-body text-body-md text-pretty text-ice-blue lg:text-body-lg">
              SRMMUN — An Initiative by SRMIST Delhi-NCR. An academic assembly
              dedicated to multilateral negotiation, rigorous policy research, and
              international diplomacy.
            </p>

            <div className="hero-stagger flex flex-col gap-gutter-sm pt-gutter-xs sm:flex-row sm:flex-wrap sm:items-center sm:gap-gutter-md sm:pt-gutter-sm">
              <Link
                to="/register"
                data-component-type="button"
                className="inline-flex items-center justify-center gap-gutter-sm rounded-sm border border-antique-gold bg-antique-gold px-gutter-xl py-3.5 text-midnight-navy transition-colors duration-180 hover:bg-gold-tint active:scale-[0.98]"
              >
                <span className="font-label text-label-lg uppercase">
                  Register as a Delegate
                </span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
              <a
                href="#committees"
                data-component-type="button"
                className="inline-flex items-center justify-center gap-gutter-sm rounded-sm border border-antique-gold bg-transparent px-gutter-xl py-3.5 text-pure-white transition-colors duration-180 hover:bg-navy-80 active:scale-[0.98]"
              >
                <span className="font-label text-label-lg uppercase">
                  Explore Committees
                </span>
              </a>
            </div>
          </div>

          <div className="col-span-12 hidden flex-col items-end justify-end gap-gutter-lg lg:col-span-4 lg:flex">
            <div className="hero-stagger flex max-w-[260px] flex-col items-center gap-gutter-sm rounded-sm border border-antique-gold bg-pure-white p-gutter-lg text-center">
              {!crestError ? (
                <img
                  src={BRAND_ASSETS.crestUrl}
                  alt="Official SRMMUN Logo"
                  onError={() => setCrestError(true)}
                  className="h-32 w-32 object-contain"
                />
              ) : (
                <div className="flex h-32 w-32 items-center justify-center font-display text-2xl font-bold text-midnight-navy">
                  SRMMUN
                </div>
              )}
              <div className="w-full border-t border-border-hairline pt-gutter-sm">
                <p className="font-label text-label-md uppercase text-midnight-navy">
                  Official Conference Crest
                </p>
                <p className="font-body text-label-md text-slate-accessible">
                  {siteSettings.hostInstitution}
                </p>
              </div>
            </div>
            <a
              href="#about"
              className="inline-flex items-center gap-2 font-label text-label-sm uppercase text-antique-gold/90 hover:text-antique-gold"
            >
              <span>Scroll to Explore</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                south
              </span>
            </a>
          </div>
        </div>
      </section>

      {/* 01 / About SRMMUN */}
      <section
        id="about"
        className="scroll-slide border-b border-border-hairline bg-warm-ivory py-gutter-xl lg:py-section-lg"
      >
        <div className="home-motion-content mx-auto grid max-w-[1360px] grid-cols-12 items-center gap-gutter-xl px-gutter-md lg:px-gutter-lg">
          <div className="col-span-12 flex flex-col gap-gutter-md lg:col-span-5">
            <div className="flex items-center gap-gutter-md">
              <span className="font-display text-headline-lg text-navy-70">01</span>
              <span className="h-px w-12 bg-antique-gold" aria-hidden="true" />
              <span className="font-label text-label-md uppercase text-navy-70">
                About SRMMUN
              </span>
            </div>
            <h2
              aria-label={aboutHeadline}
              className="home-word-heading font-headline text-display-md text-balance text-midnight-navy"
            >
              {aboutHeadline.split(' ').map((word, index, words) => (
                <span key={`${word}-${index}`} className="inline-block" aria-hidden="true">
                  {word}
                  {index < words.length - 1 ? '\u00a0' : ''}
                </span>
              ))}
            </h2>
            <p className="max-w-prose font-body text-body-md text-pretty text-light-on-surface">
              [Editorial Overview Placeholder] Hosted under the aegis of SRMIST
              Delhi-NCR, SRMMUN convenes student diplomats across structured United
              Nations councils and specialized crisis bodies to examine global
              governance challenges.
            </p>
            <p className="max-w-prose font-body text-body-md text-pretty text-light-on-surface-variant">
              [Conference Mandate Placeholder] Every session prioritizes
              substantive parliamentary procedure, evidence-backed position papers,
              and constructive multilateral consensus.
            </p>
            <div className="pt-gutter-sm">
              <Link
                to="/about"
                className="inline-flex items-center gap-gutter-sm border-b border-antique-gold pb-1 font-label text-label-lg uppercase text-midnight-navy transition-colors hover:text-navy-70"
              >
                <span>Read Conference Mandate</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  north_east
                </span>
              </Link>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-7">
            <figure className="rounded-sm border border-antique-gold/60 bg-pure-white p-gutter-sm">
              <img
                src={BRAND_ASSETS.aboutDossierUrl}
                alt="Diplomatic gavel, conference dossier, and fountain pen on committee desk"
                loading="lazy"
                data-scroll-image
                className="h-60 w-full rounded-none object-cover lg:h-[440px]"
              />
              <figcaption className="flex items-center justify-between pt-gutter-sm text-slate-accessible">
                <span className="font-label text-label-md uppercase">
                  Parliamentary Procedure &amp; Documentation
                </span>
                <span className="font-label text-label-md">[Edition Placeholder]</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* 02 / Conference Overview & Highlights */}
      <section
        id="overview"
        className="scroll-slide border-b border-border-hairline bg-ice-blue/40 py-section"
      >
        <div className="home-motion-content mx-auto max-w-[1360px] px-gutter-md lg:px-gutter-lg">
          <div className="mb-gutter-xl grid grid-cols-12 items-end gap-gutter-lg">
            <div className="col-span-12 flex items-center gap-gutter-md lg:col-span-6">
              <span className="font-display text-headline-lg text-navy-70">02</span>
              <span className="h-px w-12 bg-antique-gold" aria-hidden="true" />
              <span className="font-label text-label-md uppercase text-navy-70">
                Conference Overview &amp; Highlights
              </span>
            </div>
            <div className="col-span-12 lg:col-span-6">
              <p className="max-w-prose font-body text-body-md text-light-on-surface">
                All official delegate counts, committee capacities, and award tiers
                remain editable placeholders until confirmed by the Secretariat.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-gutter-lg md:grid-cols-3">
            {SEED_CONFERENCE_PILLARS.map((pillar) => (
              <article
                key={pillar.eyebrow}
                className="editorial-motion-card flex flex-col justify-between gap-gutter-lg rounded-sm border border-border-hairline bg-pure-white p-gutter-xl"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <span className="font-label text-label-md uppercase text-navy-70">
                    {pillar.eyebrow}
                  </span>
                  <h3 className="font-title text-title-lg text-midnight-navy">
                    {pillar.title}
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {pillar.description}
                  </p>
                </div>
                <div className="flex items-baseline justify-between border-t border-border-hairline pt-gutter-md">
                  <span className="font-label text-label-md uppercase text-slate-accessible">
                    {pillar.metaLabel}
                  </span>
                  <span className="font-title text-title-md text-midnight-navy">
                    {pillar.metaValue}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 03 / Committee Explorer (Signature Interactive Section) */}
      <section
        id="committees"
        className="scroll-slide border-b border-antique-gold/40 bg-midnight-navy py-gutter-xl text-pure-white lg:py-section-lg"
      >
        <div className="home-motion-content mx-auto max-w-[1360px] px-gutter-md lg:px-gutter-lg">
          <div className="flex flex-wrap items-end justify-between gap-gutter-lg border-b border-antique-gold/30 pb-gutter-xl">
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center gap-gutter-md">
                <span className="font-display text-headline-lg text-antique-gold">
                  03
                </span>
                <span className="h-px w-12 bg-antique-gold" aria-hidden="true" />
                <span className="font-label text-label-md uppercase text-antique-gold">
                  Committee Explorer
                </span>
              </div>
              <h2 className="font-headline text-display-md text-pure-white">
                Councils &amp; Assemblies
              </h2>
            </div>
            <p className="max-w-md font-body text-body-md text-ice-blue">
              Select or hover any council row to inspect its briefing preview. All
              committee titles, agendas, and background guides are editable
              placeholders.
            </p>
          </div>

          <div className="grid grid-cols-12 items-start gap-gutter-xl pt-gutter-xl">
            <div
              onMouseMove={handleRowMouseMove}
              onMouseLeave={() => setHoverPreviewSrc(null)}
              className="col-span-12 divide-y divide-antique-gold/25 border-b border-antique-gold/25 lg:col-span-7"
            >
              {committees.map((committee, index) => {
                const isActive = committee.id === selectedCommittee.id;
                const num = String(index + 1).padStart(2, '0');
                return (
                  <button
                    key={committee.id}
                    type="button"
                    onMouseEnter={() => {
                      setSelectedCommitteeId(committee.id);
                      setHoverPreviewSrc(committee.bannerImageUrl);
                    }}
                    onClick={() => setSelectedCommitteeId(committee.id)}
                    className={`committee-row group relative flex w-full items-center justify-between gap-gutter-md px-gutter-md py-gutter-lg text-left transition-colors ${
                      isActive ? 'is-active bg-navy-80' : 'hover:bg-navy-80'
                    }`}
                  >
                    <div className="flex items-baseline gap-gutter-md lg:gap-gutter-lg">
                      <span className="font-label text-label-lg tabular-nums text-antique-gold">
                        {num}
                      </span>
                      <div>
                        <h3
                          className={`font-headline text-headline-md transition-colors ${
                            isActive
                              ? 'text-antique-gold'
                              : 'text-pure-white group-hover:text-antique-gold'
                          }`}
                        >
                          {committee.title}
                        </h3>
                        <p className="font-body text-body-md text-ice-blue">
                          {committee.agenda}
                        </p>
                      </div>
                    </div>
                    <span
                      className="material-symbols-outlined shrink-0 text-antique-gold"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="col-span-12 lg:sticky lg:top-28 lg:col-span-5">
              <div className="flex flex-col gap-gutter-md rounded-sm border border-antique-gold/50 bg-navy-80 p-gutter-md">
                <div className="overflow-hidden">
                  <img
                    ref={previewImgRef}
                    src={selectedCommittee.bannerImageUrl}
                    alt={`${selectedCommittee.title} preview`}
                    className="h-56 w-full object-cover lg:h-72"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md uppercase text-antique-gold">
                    Council Briefing
                  </span>
                  <p className="font-body text-body-md text-pure-white">
                    {selectedCommittee.agenda}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-antique-gold/25 pt-gutter-sm">
                    <span className="font-label text-label-md text-ice-blue">
                      {selectedCommittee.backgroundGuideLabel}
                    </span>
                    <div className="flex items-center gap-gutter-md">
                      <Link
                        to={`/events/${selectedCommittee.slug}`}
                        className="font-label text-label-md uppercase text-ice-blue hover:text-antique-gold"
                      >
                        Mandate
                      </Link>
                      <Link
                        to="/register"
                        className="font-label text-label-md uppercase text-antique-gold hover:underline"
                      >
                        Apply →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Desktop cursor-following preview */}
      {isFinePointer && hoverPreviewSrc ? (
        <div
          ref={floatWrapRef}
          className="pointer-events-none fixed top-0 left-0 z-30 h-28 w-44 overflow-hidden rounded-sm border border-antique-gold bg-midnight-navy"
        >
          <img src={hoverPreviewSrc} alt="" className="h-full w-full object-cover" />
        </div>
      ) : null}

      {/* 04 / Why Participate */}
      <section
        id="journey"
        className="scroll-slide border-b border-border-hairline bg-warm-ivory py-gutter-xl lg:py-section-lg"
      >
        <div className="home-motion-content mx-auto max-w-[1360px] px-gutter-md lg:px-gutter-lg">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <span className="font-display text-headline-lg text-navy-70">04</span>
              <span className="h-px w-12 bg-antique-gold" aria-hidden="true" />
              <span className="font-label text-label-md uppercase text-navy-70">
                Why Participate
              </span>
            </div>
            <h2 className="font-headline text-display-md text-balance text-midnight-navy">
              Precision in Debate, Clarity in Procedure.
            </h2>
            <p className="max-w-prose font-body text-body-md text-light-on-surface-variant">
              SRMMUN offers delegates a structured academic environment to sharpen
              public speaking, multilateral drafting, and diplomatic negotiation
              under SRMIST Delhi-NCR.
            </p>
            <ul className="flex flex-col gap-gutter-md border-t border-border-hairline pt-gutter-sm">
              <li className="flex items-start gap-gutter-md">
                <span className="material-symbols-outlined mt-0.5 text-navy-70" aria-hidden="true">
                  gavel
                </span>
                <span className="font-body text-body-md text-light-on-surface">
                  Formal Rules of Procedure modeled on international diplomatic
                  assemblies.
                </span>
              </li>
              <li className="flex items-start gap-gutter-md">
                <span className="material-symbols-outlined mt-0.5 text-navy-70" aria-hidden="true">
                  verified_user
                </span>
                <span className="font-body text-body-md text-light-on-surface">
                  Verified individual delegate registration with opaque QR
                  conference credentials.
                </span>
              </li>
              <li className="flex items-start gap-gutter-md">
                <span className="material-symbols-outlined mt-0.5 text-navy-70" aria-hidden="true">
                  menu_book
                </span>
                <span className="font-body text-body-md text-light-on-surface">
                  Curated committee background guides and pre-conference research
                  dossiers.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 05 / Delegate Journey */}
      <section
        id="delegate-journey"
        className="scroll-slide border-b border-border-hairline bg-pure-white py-gutter-xl lg:py-section-lg"
      >
        <div className="home-motion-content mx-auto flex max-w-[1360px] flex-col gap-gutter-lg px-gutter-md lg:px-gutter-lg">
            <div className="flex items-center gap-gutter-md">
              <span className="font-display text-headline-lg text-navy-70">05</span>
              <span className="h-px w-12 bg-antique-gold" aria-hidden="true" />
              <span className="font-label text-label-md uppercase text-navy-70">
                Delegate Journey
              </span>
            </div>
            <div className="journey-step-list grid grid-cols-1 items-stretch gap-gutter-lg md:grid-cols-2 xl:grid-cols-5">
              <div className="journey-progress-line" aria-hidden="true" />
              {SEED_JOURNEY_STEPS.map((item) => (
                <article
                  key={item.step}
                  className="journey-burning-card editorial-motion-card flex flex-col gap-gutter-sm rounded-sm border border-border-hairline bg-pure-white p-gutter-lg"
                  tabIndex={0}
                  onMouseMove={handleJourneyCardMouseMove}
                  onMouseLeave={resetJourneyCardPointer}
                >
                  <span className="journey-burning-embers" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="journey-step-marker font-label text-label-md uppercase text-navy-70">
                    {item.step}
                  </span>
                  <h3 className="font-headline text-headline-md text-midnight-navy">
                    {item.title}
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
        </div>
      </section>

      {/* 06 / Schedule Preview */}
      <section
        id="schedule"
        className="scroll-slide border-b border-border-hairline bg-pure-white py-section"
      >
        <div className="home-motion-content mx-auto max-w-[1360px] px-gutter-md lg:px-gutter-lg">
          <div className="mb-gutter-xl flex flex-wrap items-end justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center gap-gutter-md">
                <span className="font-display text-headline-lg text-navy-70">06</span>
                <span className="h-px w-12 bg-antique-gold" aria-hidden="true" />
                <span className="font-label text-label-md uppercase text-navy-70">
                  Schedule Preview
                </span>
              </div>
              <h2 className="font-headline text-display-md text-midnight-navy">
                Conference Timetable
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm" role="tablist" aria-label="Schedule Days">
              {([1, 2] as const).map((day) => (
                <button
                  key={day}
                  type="button"
                  role="tab"
                  aria-selected={activeScheduleDay === day}
                  onClick={() => setActiveScheduleDay(day)}
                  className={`rounded-sm px-gutter-md py-2 font-label text-label-md uppercase transition-colors ${
                    activeScheduleDay === day
                      ? 'bg-midnight-navy text-pure-white'
                      : 'border border-border-hairline bg-light-surface text-midnight-navy hover:border-antique-gold'
                  }`}
                >
                  Day 0{day}
                </button>
              ))}
              <Link
                to="/schedule"
                className="ml-gutter-sm border-b border-antique-gold pb-0.5 font-label text-label-md uppercase text-navy-70 hover:text-midnight-navy"
              >
                Full Timeline →
              </Link>
            </div>
          </div>

          <div
            ref={schedulePanelRef}
            className="divide-y divide-border-hairline border-y border-border-hairline"
          >
            {schedulePreviewSessions.map((session) => (
              <div
                key={session.id}
                className="grid grid-cols-12 items-center gap-gutter-md py-gutter-md"
              >
                <span className="col-span-12 font-label text-label-lg tabular-nums text-navy-70 sm:col-span-3">
                  {session.timeRange}
                </span>
                <span className="col-span-12 font-title text-title-md text-midnight-navy sm:col-span-5">
                  {session.title}
                </span>
                <span className="col-span-12 font-body text-body-md text-slate-accessible sm:col-span-4 sm:text-right">
                  {session.venue}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ParticipantPassPreview />

      {/* 08 & 09 / Secretariat & Sponsors */}
      <section
        id="secretariat"
        className="scroll-slide border-b border-border-hairline bg-warm-ivory py-gutter-xl lg:py-section-lg"
      >
        <div className="home-motion-content mx-auto grid max-w-[1360px] grid-cols-12 gap-gutter-xl px-gutter-md lg:px-gutter-lg">
          <div className="col-span-12 flex flex-col gap-gutter-lg lg:col-span-6">
            <div className="flex items-center gap-gutter-md">
              <span className="font-display text-headline-lg text-navy-70">08</span>
              <span className="h-px w-12 bg-antique-gold" aria-hidden="true" />
              <span className="font-label text-label-md uppercase text-navy-70">
                Secretariat &amp; Organising Team
              </span>
            </div>
            <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
              {SEED_SECRETARIAT.map((member) => (
                <article
                  key={member.id}
                  className="editorial-motion-card rounded-sm border border-border-hairline bg-pure-white p-gutter-lg"
                >
                  <p className="font-label text-label-md uppercase text-navy-70">
                    {member.role}
                  </p>
                  <p className="mt-1 font-headline text-headline-md text-midnight-navy">
                    {member.name}
                  </p>
                  <p className="mt-1 font-body text-body-md text-slate-accessible">
                    {member.affiliation}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <div id="sponsors" className="col-span-12 flex flex-col gap-gutter-lg lg:col-span-6">
            <div className="flex items-center gap-gutter-md">
              <span className="font-display text-headline-lg text-navy-70">09</span>
              <span className="h-px w-12 bg-antique-gold" aria-hidden="true" />
              <span className="font-label text-label-md uppercase text-navy-70">
                Sponsors &amp; Institutional Partners
              </span>
            </div>
            <div className="flex h-full flex-col justify-between gap-gutter-lg rounded-sm border border-border-hairline bg-pure-white p-gutter-xl">
              <p className="font-body text-body-md text-light-on-surface-variant">
                Partner organizations and institutional patrons supporting SRMMUN
                will appear here once finalized.
              </p>
              <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                {sponsors.slice(1, 5).map((slot) => (
                  <div
                    key={slot.id}
                    className="rounded-sm border border-dashed border-border-hairline p-gutter-lg text-center"
                  >
                    <span className="font-label text-label-md uppercase text-slate-accessible">
                      [{slot.tierLabel}]
                    </span>
                  </div>
                ))}
              </div>
              <Link
                to="/contact"
                className="inline-flex items-center gap-gutter-sm self-start border-b border-antique-gold pb-1 font-label text-label-md uppercase text-midnight-navy hover:text-navy-70"
              >
                <span>Request Sponsorship Prospectus</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 10 / Registration CTA */}
      <section id="register-cta" className="scroll-slide bg-midnight-navy py-section-lg text-pure-white">
        <div className="home-motion-content mx-auto flex max-w-[1360px] flex-col items-center gap-gutter-lg px-gutter-md text-center lg:px-gutter-lg">
          <span className="font-label text-label-md uppercase text-antique-gold">
            10 / Delegate Applications
          </span>
          <h2 className="max-w-3xl font-headline text-display-md text-balance text-pure-white">
            Reserve Your Seat in the Assembly.
          </h2>
          <p className="max-w-2xl font-body text-body-lg text-pretty text-ice-blue">
            Individual delegate registration with SRMIST and Non-SRM institutional
            verification, mandatory Email OTP gate, and Razorpay checkout.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-gutter-md pt-gutter-sm">
            <Link
              to="/register"
              data-component-type="button"
              className="inline-flex items-center justify-center gap-gutter-sm rounded-sm border border-antique-gold bg-antique-gold px-gutter-xl py-3.5 text-midnight-navy transition-colors hover:bg-gold-tint"
            >
              <span className="font-label text-label-lg uppercase">
                Begin Delegate Registration
              </span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-gutter-sm rounded-sm border border-antique-gold/60 bg-transparent px-gutter-xl py-3.5 text-pure-white transition-colors hover:bg-navy-80"
            >
              <span className="font-label text-label-lg uppercase">
                Returning Delegate Login
              </span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
