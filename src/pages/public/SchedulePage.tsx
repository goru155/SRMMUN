import { useEffect, useRef, useState } from 'react';
import { createScope } from 'animejs';
import {
  animate,
  EASE_EDITORIAL,
  prefersReducedMotion,
  useHeroEntrance,
} from '@/animations/motion';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { SEED_SCHEDULE_SESSIONS, SEED_SITE_SETTINGS } from '@/services/seedData';
import { getPublicSchedule } from '@/services/public-data';
import type { ScheduleSession } from '@/types';

// Displays the conference timeline using published database schedule rows when available.
export function SchedulePage() {
  useDocumentTitle('Order of Proceedings — Schedule');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [sessions, setSessions] = useState<ScheduleSession[]>(SEED_SCHEDULE_SESSIONS);

  useEffect(() => {
    // Empty results and connection errors leave the sample timetable in place.
    let active = true;
    void getPublicSchedule()
      .then((rows) => {
        if (active && rows.length > 0) setSessions(rows);
      })
      .catch((error: unknown) => {
        console.error('Unable to load schedule from Supabase; using sample content.', error);
      });
    return () => {
      active = false;
    };
  }, []);

  useHeroEntrance(rootRef, '.hero-stagger');

  useEffect(() => {
    const reduced = prefersReducedMotion();
    const container = rootRef.current;
    if (!container || reduced || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const scope = createScope({ root: rootRef });

    const sessionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const target = entry.target as HTMLElement;
          scope.add(() => {
            animate(target, {
              translateY: [22, 0],
              opacity: [0, 1],
              duration: 540,
              ease: EASE_EDITORIAL,
            });
          });
          sessionObserver.unobserve(target);
        });
      },
      { threshold: 0.16 },
    );

    container.querySelectorAll<HTMLElement>('.session-item').forEach((el) => {
      el.style.opacity = '0';
      sessionObserver.observe(el);
    });

    const lineObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const target = entry.target as SVGLineElement;
          scope.add(() => {
            animate(target, {
              strokeDashoffset: [100, 0],
              duration: 900,
              ease: EASE_EDITORIAL,
            });
          });
          lineObserver.unobserve(target);
        });
      },
      { threshold: 0.1 },
    );

    container
      .querySelectorAll<SVGLineElement>('.timeline-line')
      .forEach((line) => lineObserver.observe(line));

    return () => {
      sessionObserver.disconnect();
      lineObserver.disconnect();
      scope.revert();
    };
  }, []);

  const day1Sessions = sessions.filter((s) => s.dayNumber === 1);
  const day2Sessions = sessions.filter((s) => s.dayNumber === 2);

  return (
    <div ref={rootRef}>
      {/* Hero */}
      <section className="border-b border-antique-gold/40 bg-midnight-navy text-pure-white">
        <div className="mx-auto grid max-w-[1360px] grid-cols-12 items-end gap-gutter-xl px-gutter-md py-section lg:px-gutter-lg">
          <div className="col-span-12 flex flex-col gap-gutter-md lg:col-span-8">
            <span className="hero-stagger font-label text-label-md uppercase text-antique-gold">
              Conference Timetable • {SEED_SITE_SETTINGS.datesLabel}
            </span>
            <h1 className="hero-stagger font-display text-display-lg text-balance uppercase text-pure-white">
              Order of Proceedings
            </h1>
            <p className="hero-stagger max-w-prose font-body text-body-lg text-pretty text-ice-blue">
              Two days of plenary addresses, committee sessions, and diplomatic
              deliberations at {SEED_SITE_SETTINGS.hostInstitution}.
            </p>
          </div>
          <div className="hero-stagger col-span-12 flex lg:col-span-4 lg:justify-end">
            <div className="flex flex-col gap-1 rounded-sm border border-antique-gold/40 bg-navy-80 p-gutter-lg">
              <span className="font-label text-label-sm uppercase text-antique-gold">
                Delegate Check-in
              </span>
              <span className="font-body text-body-md text-pure-white">
                QR Entry Pass Required at Gate
              </span>
              <span className="font-label text-label-sm text-ice-blue">
                Doors open 08:00 IST • Formal Western / Indian
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Day 01 & Day 02 Timelines */}
      <section className="mx-auto flex max-w-[1360px] flex-col gap-section px-gutter-md py-section lg:px-gutter-lg">
        {[
          {
            id: 'day-1-section',
            eyebrow: 'Day 01 • [Saturday / Date Placeholder]',
            title: 'Check-In, Opening & Sessions I–II',
            hours: '08:00 — 18:30 IST',
            sessions: day1Sessions,
          },
          {
            id: 'day-2-section',
            eyebrow: 'Day 02 • [Sunday / Date Placeholder]',
            title: 'Morning Check-In, Sessions III–IV & Closing',
            hours: '08:30 — 19:00 IST',
            sessions: day2Sessions,
          },
        ].map((day, idx) => (
          <div
            key={day.id}
            id={day.id}
            className={`flex scroll-mt-28 flex-col gap-gutter-lg ${
              idx > 0 ? 'border-t border-border-hairline pt-gutter-lg' : ''
            }`}
          >
            <header className="flex flex-wrap items-center justify-between gap-gutter-md rounded-sm border-l-4 border-antique-gold bg-midnight-navy p-gutter-lg text-pure-white">
              <div>
                <span className="font-label text-label-md uppercase text-antique-gold">
                  {day.eyebrow}
                </span>
                <h2 className="font-headline text-headline-lg text-pure-white">
                  {day.title}
                </h2>
              </div>
              <span className="rounded-sm border border-antique-gold/60 px-3 py-1 font-label text-label-sm uppercase text-ice-blue">
                {day.hours}
              </span>
            </header>

            <div className="relative pl-6 sm:pl-8">
              <svg
                className="pointer-events-none absolute top-2 left-1.5 h-full w-1 sm:left-2"
                preserveAspectRatio="none"
                viewBox="0 0 2 100"
                aria-hidden="true"
              >
                <line
                  className="timeline-line"
                  x1="1"
                  y1="0"
                  x2="1"
                  y2="100"
                  stroke="#C5A052"
                  strokeWidth="2"
                  strokeDasharray="100"
                  strokeDashoffset="0"
                />
              </svg>

              <div className="flex flex-col gap-gutter-lg">
                {day.sessions.map((session) => (
                  <article
                    key={session.id}
                    className={`session-item relative flex flex-col gap-2 rounded-sm bg-pure-white p-gutter-lg ${
                      session.isFeatured
                        ? 'border-2 border-antique-gold'
                        : 'border border-border-hairline'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-label text-label-md uppercase tabular-nums text-navy-70">
                        {session.timeRange}
                      </span>
                      <span
                        className={`rounded-sm px-2.5 py-0.5 font-label text-label-sm uppercase ${
                          session.isFeatured || session.isDayEnd
                            ? 'bg-midnight-navy text-antique-gold'
                            : 'bg-ice-blue text-midnight-navy'
                        }`}
                      >
                        {session.venue}
                      </span>
                    </div>
                    <h3 className="font-headline text-headline-md text-midnight-navy">
                      {session.title}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {session.description}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        ))}

        {/* Bottom Jump to Day Schedule */}
        <nav
          aria-label="Jump to Day Schedule"
          className="flex flex-col gap-gutter-md border-t border-border-hairline pt-gutter-xl"
        >
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md uppercase text-navy-70">
              Jump to Day Schedule
            </span>
            <span className="font-label text-label-sm uppercase text-slate-accessible">
              Select a day to return
            </span>
          </div>
          <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2">
            <a
              href="#day-1-section"
              className="group flex items-center justify-between rounded-sm border border-antique-gold/60 bg-midnight-navy p-gutter-xl text-pure-white transition-all duration-180 hover:-translate-y-0.5 hover:border-antique-gold"
            >
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase text-antique-gold">
                  Day 01 • [Saturday / Date Placeholder]
                </span>
                <span className="font-headline text-headline-md text-pure-white">
                  Opening &amp; Sessions I–II
                </span>
              </div>
              <span
                className="material-symbols-outlined text-headline-md text-antique-gold transition-transform duration-180 group-hover:-translate-y-1"
                aria-hidden="true"
              >
                north
              </span>
            </a>

            <a
              href="#day-2-section"
              className="group flex items-center justify-between rounded-sm border border-border-hairline bg-pure-white p-gutter-xl text-midnight-navy transition-all duration-180 hover:-translate-y-0.5 hover:border-antique-gold"
            >
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase text-navy-70">
                  Day 02 • [Sunday / Date Placeholder]
                </span>
                <span className="font-headline text-headline-md text-midnight-navy">
                  Sessions III–IV &amp; Closing
                </span>
              </div>
              <span
                className="material-symbols-outlined text-headline-md text-navy-70 transition-transform duration-180 group-hover:-translate-y-1"
                aria-hidden="true"
              >
                north
              </span>
            </a>
          </div>
        </nav>
      </section>
    </div>
  );
}
