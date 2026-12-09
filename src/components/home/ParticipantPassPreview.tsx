import { useEffect, useRef } from 'react';
import { animate, EASE_EDITORIAL, prefersReducedMotion } from '@/animations/motion';
import { HoloCard } from '@/components/dashboard/HoloCard';

export function ParticipantPassPreview() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const card = cardRef.current;
    if (!section || !card || prefersReducedMotion()) return;
    if (typeof IntersectionObserver === 'undefined') return;

    let animation: ReturnType<typeof animate> | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        animation = animate(card, {
          opacity: [0.55, 1],
          translateY: [28, 0],
          rotateX: [7, 0],
          rotateY: [-14, 0],
          duration: 900,
          ease: EASE_EDITORIAL,
        });
        observer.disconnect();
      },
      { threshold: 0.18 },
    );

    observer.observe(section);
    return () => {
      observer.disconnect();
      animation?.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="participant-pass"
      className="scroll-slide border-b border-border-hairline bg-ice-blue/30 py-section lg:py-section-lg"
    >
      <div className="home-motion-content mx-auto grid max-w-[1360px] grid-cols-12 items-center gap-gutter-xl px-gutter-md lg:px-gutter-lg">
        <div className="col-span-12 flex flex-col gap-gutter-md lg:col-span-6">
          <div className="flex items-center gap-gutter-md">
            <span className="font-display text-headline-lg text-navy-70">07</span>
            <span className="h-px w-12 bg-antique-gold" aria-hidden="true" />
            <span className="font-label text-label-md uppercase text-navy-70">
              Participant Pass
            </span>
          </div>
          <h2 className="font-headline text-display-md text-balance text-midnight-navy">
            Your Place at the Table.
          </h2>
          <p className="max-w-prose font-body text-body-md text-light-on-surface-variant">
            A verified delegate credential brings your council details, payment
            status, and entry information together in one place.
          </p>
          <p className="font-label text-label-sm uppercase tracking-wide text-slate-accessible">
            Illustrative preview · Sample details · Not a real or scannable pass
          </p>
        </div>

        <div className="col-span-12 flex justify-center lg:col-span-6 lg:justify-end">
          <HoloCard className="w-full max-w-[360px] rounded-sm">
            <article
              ref={cardRef}
              className="pass-preview-card relative flex w-full flex-col gap-gutter-md overflow-hidden rounded-sm border-2 border-antique-gold bg-pure-white p-gutter-lg text-midnight-navy shadow-[0_24px_70px_rgba(7,29,51,0.16)] sm:p-gutter-xl"
              aria-label="Illustrative SRMMUN participant-pass preview"
            >
              <span className="pass-preview-sheen" aria-hidden="true" />
              <div className="relative z-10 flex items-center justify-between border-b border-antique-gold/60 pb-gutter-md">
                <div>
                  <p className="font-headline text-headline-md tracking-wide">
                    SRMMUN
                  </p>
                  <p className="font-label text-label-sm uppercase text-navy-70">
                    Participant credential
                  </p>
                </div>
                <span className="rounded-sm border border-antique-gold px-2 py-1 font-label text-label-sm uppercase text-navy-70">
                  Preview
                </span>
              </div>

              <div className="relative z-10 flex items-center gap-gutter-md">
                <div
                  className="flex h-20 w-16 shrink-0 items-center justify-center border border-border-hairline bg-light-surface font-display text-2xl text-navy-70"
                  aria-label="Portrait placeholder"
                >
                  SC
                </div>
                <div className="min-w-0">
                  <p className="font-label text-label-sm uppercase text-slate-accessible">
                    Delegate
                  </p>
                  <p className="font-headline text-headline-md">Sample Delegate</p>
                  <p className="font-label text-label-sm uppercase text-navy-70">
                    SRMIST Delhi-NCR
                  </p>
                </div>
              </div>

              <dl className="relative z-10 grid grid-cols-2 gap-x-gutter-md gap-y-gutter-sm border-y border-border-hairline py-gutter-md">
                <div>
                  <dt className="font-label text-label-sm uppercase text-slate-accessible">
                    Council
                  </dt>
                  <dd className="font-body text-body-md">UN Security Council</dd>
                </div>
                <div>
                  <dt className="font-label text-label-sm uppercase text-slate-accessible">
                    Status
                  </dt>
                  <dd className="font-body text-body-md">Sample only</dd>
                </div>
                <div>
                  <dt className="font-label text-label-sm uppercase text-slate-accessible">
                    Event dates
                  </dt>
                  <dd className="font-body text-body-md">To be announced</dd>
                </div>
                <div>
                  <dt className="font-label text-label-sm uppercase text-slate-accessible">
                    Registration
                  </dt>
                  <dd className="font-label text-label-sm tabular-nums">
                    SRMMUN-XXXX
                  </dd>
                </div>
              </dl>

              <div className="relative z-10 flex items-center justify-between gap-gutter-md">
                <div className="flex h-14 w-14 items-center justify-center border border-dashed border-navy-70 px-1 text-center font-label text-[8px] uppercase leading-tight text-navy-70">
                  QR preview
                  <br />
                  not scannable
                </div>
                <span className="font-label text-label-sm uppercase text-slate-accessible">
                  Official pass issued after confirmation
                </span>
              </div>
            </article>
          </HoloCard>
        </div>
      </div>
    </section>
  );
}
/*
import { useEffect, useRef } from 'react';
import { animate, EASE_EDITORIAL, prefersReducedMotion } from '@/animations/motion';
import { HoloCard } from '@/components/dashboard/HoloCard';

export function ParticipantPassPreview() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const card = cardRef.current;
    if (!section || !card || prefersReducedMotion()) return;
    if (typeof IntersectionObserver === 'undefined') return;

    let animation: ReturnType<typeof animate> | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        animation = animate(card, {
          opacity: [0.55, 1],
          translateY: [28, 0],
          rotateX: [7, 0],
          rotateY: [-14, 0],
          duration: 900,
          ease: EASE_EDITORIAL,
        });
        observer.disconnect();
      },
      { threshold: 0.18 },
    );

    observer.observe(section);
    return () => {
      observer.disconnect();
      animation?.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="participant-pass"
      className="scroll-slide border-b border-border-hairline bg-ice-blue/30 py-section lg:py-section-lg"
    >
      <div className="home-motion-content mx-auto grid max-w-[1360px] grid-cols-12 items-center gap-gutter-xl px-gutter-md lg:px-gutter-lg">
        <div className="col-span-12 flex flex-col gap-gutter-md lg:col-span-6">
          <div className="flex items-center gap-gutter-md">
            <span className="font-display text-headline-lg text-navy-70">07</span>
            <span className="h-px w-12 bg-antique-gold" aria-hidden="true" />
            <span className="font-label text-label-md uppercase text-navy-70">
              Participant Pass
            </span>
          </div>
          <h2 className="font-headline text-display-md text-balance text-midnight-navy">
            Your Place at the Table.
          </h2>
          <p className="max-w-prose font-body text-body-md text-light-on-surface-variant">
            A verified delegate credential brings your council details, payment
            status, and entry information together in one place.
          </p>
          <p className="font-label text-label-sm uppercase tracking-wide text-slate-accessible">
            Illustrative preview · Sample details · Not a real or scannable pass
          </p>
        </div>

        <div className="col-span-12 flex justify-center lg:col-span-6 lg:justify-end">
          <HoloCard className="w-full max-w-[360px] rounded-sm">
            <article
              ref={cardRef}
              className="pass-preview-card relative flex w-full flex-col gap-gutter-md overflow-hidden rounded-sm border-2 border-antique-gold bg-pure-white p-gutter-lg text-midnight-navy shadow-[0_24px_70px_rgba(7,29,51,0.16)] sm:p-gutter-xl"
              aria-label="Illustrative SRMMUN participant-pass preview"
            >
              <span className="pass-preview-sheen" aria-hidden="true" />
              <div className="relative z-10 flex items-center justify-between border-b border-antique-gold/60 pb-gutter-md">
                <div>
                  <p className="font-headline text-headline-md tracking-wide">
                    SRMMUN
                  </p>
                  <p className="font-label text-label-sm uppercase text-navy-70">
                    Participant credential
                  </p>
                </div>
                <span className="rounded-sm border border-antique-gold px-2 py-1 font-label text-label-sm uppercase text-navy-70">
                  Preview
                </span>
              </div>

              <div className="relative z-10 flex items-center gap-gutter-md">
                <div
                  className="flex h-20 w-16 shrink-0 items-center justify-center border border-border-hairline bg-light-surface font-display text-2xl text-navy-70"
                  aria-label="Portrait placeholder"
                >
                  SC
                </div>
                <div className="min-w-0">
                  <p className="font-label text-label-sm uppercase text-slate-accessible">
                    Delegate
                  </p>
                  <p className="font-headline text-headline-md">Sample Delegate</p>
                  <p className="font-label text-label-sm uppercase text-navy-70">
                    SRMIST Delhi-NCR
                  </p>
                </div>
              </div>

              <dl className="relative z-10 grid grid-cols-2 gap-x-gutter-md gap-y-gutter-sm border-y border-border-hairline py-gutter-md">
                <div>
                  <dt className="font-label text-label-sm uppercase text-slate-accessible">
                    Council
                  </dt>
                  <dd className="font-body text-body-md">UN Security Council</dd>
                </div>
                <div>
                  <dt className="font-label text-label-sm uppercase text-slate-accessible">
                    Status
                  </dt>
                  <dd className="font-body text-body-md">Sample only</dd>
                </div>
                <div>
                  <dt className="font-label text-label-sm uppercase text-slate-accessible">
                    Event dates
                  </dt>
                  <dd className="font-body text-body-md">To be announced</dd>
                </div>
                <div>
                  <dt className="font-label text-label-sm uppercase text-slate-accessible">
                    Registration
                  </dt>
                  <dd className="font-label text-label-sm tabular-nums">
                    SRMMUN-XXXX
                  </dd>
                </div>
              </dl>

              <div className="relative z-10 flex items-center justify-between gap-gutter-md">
                <div className="flex h-14 w-14 items-center justify-center border border-dashed border-navy-70 px-1 text-center font-label text-[8px] uppercase leading-tight text-navy-70">
                  QR preview
                  <br />
                  not scannable
                </div>
                <span className="font-label text-label-sm uppercase text-slate-accessible">
                  Official pass issued after confirmation
                </span>
              </div>
            </article>
          </HoloCard>
        </div>
      </div>
    </section>
  );
}*/