import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useHeroEntrance } from '@/animations/motion';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { SEED_FAQS } from '@/services/seedData';

export function FaqPage() {
  useDocumentTitle('Frequently Asked Questions');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string | null>(SEED_FAQS[0].id);

  useHeroEntrance(rootRef, '.hero-stagger');

  return (
    <div ref={rootRef}>
      <section className="border-b border-antique-gold/40 bg-midnight-navy text-pure-white">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-gutter-md px-gutter-md py-section lg:px-gutter-lg">
          <span className="hero-stagger font-label text-label-md uppercase text-antique-gold">
            Conference Guidelines &amp; Policies
          </span>
          <h1 className="hero-stagger font-display text-display-lg text-balance uppercase text-pure-white">
            Frequently Asked Questions
          </h1>
          <p className="hero-stagger max-w-prose font-body text-body-lg text-ice-blue">
            Answers covering SRM / Non-SRM institutional verification, Email OTP
            gating, Razorpay checkout, QR entry passes, and refund policies.
          </p>
        </div>
      </section>

      <section className="mx-auto flex max-w-[1360px] flex-col gap-gutter-lg px-gutter-md py-section lg:px-gutter-lg">
        <div className="flex flex-col gap-gutter-sm">
          {SEED_FAQS.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <article
                key={faq.id}
                className="overflow-hidden rounded-sm border border-border-hairline bg-pure-white"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                  className="flex w-full items-center justify-between gap-gutter-md p-gutter-lg text-left"
                >
                  <span className="font-headline text-title-lg text-midnight-navy">
                    {faq.question}
                  </span>
                  <span
                    className="material-symbols-outlined shrink-0 text-title-lg text-navy-70"
                    aria-hidden="true"
                  >
                    {isOpen ? 'expand_less' : 'expand_more'}
                  </span>
                </button>
                {isOpen ? (
                  <div className="border-t border-border-hairline px-gutter-lg pt-gutter-md pb-gutter-lg">
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {faq.answer}
                    </p>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-md rounded-sm border border-border-hairline bg-pure-white p-gutter-xl">
          <p className="font-body text-body-md text-light-on-surface-variant">
            Still need assistance from the Organizing Committee?
          </p>
          <Link
            to="/contact"
            className="rounded-sm bg-midnight-navy px-gutter-xl py-3 font-label text-label-md uppercase text-pure-white transition-colors hover:bg-navy-80"
          >
            Contact Secretariat →
          </Link>
        </div>
      </section>
    </div>
  );
}
