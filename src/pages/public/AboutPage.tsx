import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useHeroEntrance, useScrollReveal } from '@/animations/motion';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import {
  BRAND_ASSETS,
  SEED_SECRETARIAT,
  SEED_SITE_SETTINGS,
} from '@/services/seedData';

export function AboutPage() {
  useDocumentTitle('About & Secretariat');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const location = useLocation();

  useHeroEntrance(rootRef, '.hero-stagger');
  useScrollReveal(rootRef, '.reveal-item');

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location.hash]);

  return (
    <div ref={rootRef}>
      {/* Midnight Navy Hero */}
      <section className="border-b border-antique-gold/40 bg-midnight-navy text-pure-white">
        <div className="mx-auto grid max-w-[1360px] grid-cols-12 items-end gap-gutter-xl px-gutter-md py-section lg:px-gutter-lg">
          <div className="col-span-12 flex flex-col gap-gutter-md lg:col-span-8">
            <span className="hero-stagger font-label text-label-md uppercase text-antique-gold">
              Inaugural Edition • {SEED_SITE_SETTINGS.hostInstitution}
            </span>
            <h1 className="hero-stagger font-display text-display-lg text-balance uppercase text-pure-white">
              The Diplomatic Mandate
            </h1>
            <p className="hero-stagger max-w-prose font-body text-body-lg text-pretty text-ice-blue">
              SRMMUN convenes student delegates across India for two days of
              structured multilateral debate, rigorous policy drafting, and
              parliamentary procedure.
            </p>
          </div>
          <div className="hero-stagger col-span-12 flex lg:col-span-4 lg:justify-end">
            <div className="flex flex-col gap-1 rounded-sm border border-antique-gold/40 bg-navy-80 p-gutter-lg">
              <span className="font-label text-label-sm uppercase text-antique-gold">
                Host Institution
              </span>
              <span className="font-body text-body-md text-pure-white">
                {SEED_SITE_SETTINGS.hostInstitution} Campus
              </span>
              <span className="font-label text-label-sm text-ice-blue">
                Modinagar • Ghaziabad
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Story + Photography */}
      <section className="mx-auto grid max-w-[1360px] grid-cols-12 items-center gap-gutter-xl px-gutter-md py-section lg:px-gutter-lg">
        <div className="col-span-12 flex flex-col gap-gutter-lg lg:col-span-6">
          <span className="font-label text-label-md uppercase text-navy-70">
            Institutional Vision
          </span>
          <h2 className="font-headline text-headline-lg text-midnight-navy">
            Rigorous Debate, Built on Diplomacy
          </h2>
          <p className="font-body text-body-md text-pretty text-light-on-surface-variant">
            Founded as an academic initiative by SRMIST Delhi-NCR, SRMMUN
            prioritizes substantive research, disciplined parliamentary procedure,
            and consensus-driven resolution drafting over theatrical rhetoric.
          </p>
          <div className="grid grid-cols-2 gap-gutter-md border-t border-border-hairline pt-gutter-sm">
            <div>
              <span className="font-headline text-headline-md tabular-nums text-midnight-navy">
                4 Councils
              </span>
              <span className="block font-label text-label-sm uppercase text-slate-accessible">
                UN, Crisis &amp; National
              </span>
            </div>
            <div>
              <span className="font-headline text-headline-md tabular-nums text-midnight-navy">
                2 Days
              </span>
              <span className="block font-label text-label-sm uppercase text-slate-accessible">
                Plenary &amp; Chambers
              </span>
            </div>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-6">
          <div className="reveal-item overflow-hidden rounded-sm border border-border-hairline">
            <img
              src={BRAND_ASSETS.aboutMandateUrl}
              alt="Delegates reviewing diplomatic policy dossiers"
              loading="lazy"
              className="h-56 w-full object-cover lg:h-[420px]"
            />
          </div>
        </div>
      </section>

      {/* Secretariat Leadership */}
      <section
        id="secretariat-grid"
        className="scroll-mt-24 border-y border-border-hairline bg-pure-white py-section"
      >
        <div className="mx-auto flex max-w-[1360px] flex-col gap-gutter-xl px-gutter-md lg:px-gutter-lg">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md">
            <div>
              <span className="font-label text-label-md uppercase text-navy-70">
                Organizing Committee
              </span>
              <h2 className="font-headline text-headline-lg text-midnight-navy">
                The Secretariat
              </h2>
            </div>
            <span className="font-label text-label-sm uppercase text-slate-accessible">
              Editable Placeholders
            </span>
          </div>

          <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 lg:grid-cols-4">
            {SEED_SECRETARIAT.map((member) => (
              <article
                key={member.id}
                className="reveal-item flex flex-col gap-2 rounded-sm border border-border-hairline bg-light-surface p-gutter-lg"
              >
                <span className="font-label text-label-sm uppercase text-navy-70">
                  {member.role}
                </span>
                <h3 className="font-headline text-headline-md text-midnight-navy">
                  {member.name}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {member.responsibilities}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
