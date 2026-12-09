import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  animate,
  EASE_EDITORIAL,
  prefersReducedMotion,
  useHeroEntrance,
} from '@/animations/motion';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { isValidEmail } from '@/lib/validation';
import { SEED_FAQS, SEED_SITE_SETTINGS } from '@/services/seedData';
import { submitContactEnquiry } from '@/services/contact';

const ENQUIRY_TOPICS = [
  'General Delegate Enquiry',
  'Sponsorship & Partnerships',
  'Registration & Email OTP Support',
  'Venue & Accommodation',
] as const;

export function ContactPage() {
  useDocumentTitle('Contact & Policy FAQ');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const feedbackRef = useRef<HTMLDivElement | null>(null);
  const [searchParams] = useSearchParams();

  const initialTopic = searchParams.get('topic');
  const matchedTopic =
    ENQUIRY_TOPICS.find((t) => t === initialTopic) ?? ENQUIRY_TOPICS[0];

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<string>(matchedTopic);
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [emailNotified, setEmailNotified] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string | null>(SEED_FAQS[0].id);

  useHeroEntrance(rootRef, '.hero-stagger');

  useEffect(() => {
    if (!submitted || !feedbackRef.current || prefersReducedMotion()) return;
    const anim = animate(feedbackRef.current, {
      translateY: [8, 0],
      opacity: [0, 1],
      duration: 280,
      ease: EASE_EDITORIAL,
    });
    return () => {
      anim.revert();
    };
  }, [submitted]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const honeypotValue = (event.currentTarget.elements.namedItem('website') as HTMLInputElement).value;

    if (!fullName.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!isValidEmail(email)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setFormError('Please enter a brief message (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitContactEnquiry({
        name: fullName.trim(),
        email: email.trim(),
        subject: topic,
        message: message.trim(),
        enquiry_type: topic,
        website: honeypotValue,
      });
      setEmailNotified(result.emailNotified);
      setSubmitted(true);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to submit your enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div ref={rootRef}>
      <section className="border-b border-antique-gold/40 bg-midnight-navy text-pure-white">
        <div className="mx-auto grid max-w-[1360px] grid-cols-12 items-end gap-gutter-xl px-gutter-md py-section lg:px-gutter-lg">
          <div className="col-span-12 flex flex-col gap-gutter-md lg:col-span-8">
            <span className="hero-stagger font-label text-label-md uppercase text-antique-gold">
              Delegate Support &amp; Secretariat Desk
            </span>
            <h1 className="hero-stagger font-display text-display-lg text-balance uppercase text-pure-white">
              Contact &amp; Policy FAQ
            </h1>
            <p className="hero-stagger max-w-prose font-body text-body-lg text-pretty text-ice-blue">
              Reach the Organizing Committee for delegation queries, sponsorship
              partnerships, or technical assistance with OTP and Razorpay
              verification.
            </p>
          </div>
          <div className="hero-stagger col-span-12 flex lg:col-span-4 lg:justify-end">
            <div className="flex flex-col gap-1 rounded-sm border border-antique-gold/40 bg-navy-80 p-gutter-lg">
              <span className="font-label text-label-sm uppercase text-antique-gold">
                Direct Desk
              </span>
              <span className="font-body text-body-md text-pure-white">
                {SEED_SITE_SETTINGS.contactEmail}
              </span>
              <span className="font-label text-label-sm text-ice-blue">
                {SEED_SITE_SETTINGS.hostInstitution} • {SEED_SITE_SETTINGS.venue}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1360px] grid-cols-12 items-start gap-gutter-xl px-gutter-md py-section lg:px-gutter-lg">
        {/* Left 6 cols: Secretariat Enquiry Form */}
        <div className="col-span-12 flex flex-col gap-gutter-lg rounded-sm border border-border-hairline bg-pure-white p-gutter-xl lg:col-span-6">
          <div className="border-b border-border-hairline pb-gutter-md">
            <span className="font-label text-label-sm uppercase text-navy-70">
              Enquiry Dispatch
            </span>
            <h2 className="font-headline text-headline-lg text-midnight-navy">
              Write to the Secretariat
            </h2>
          </div>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
            <div aria-hidden="true" className="hidden">
              <label>
                Leave this field blank
                <input name="website" type="text" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-midnight-navy">
                Full Name *
              </span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setSubmitted(false);
                }}
                placeholder="Delegate or Faculty Advisor name"
                className="rounded-sm border border-light-outline-variant bg-pure-white px-3 py-2.5 text-body-md text-midnight-navy"
              />
            </label>

            <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-midnight-navy">
                  Email Address *
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setSubmitted(false);
                  }}
                  placeholder="name@institution.edu"
                  className="rounded-sm border border-light-outline-variant bg-pure-white px-3 py-2.5 text-body-md text-midnight-navy"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-midnight-navy">
                  Enquiry Category
                </span>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="rounded-sm border border-light-outline-variant bg-pure-white px-3 py-2.5 text-body-md text-midnight-navy"
                >
                  {ENQUIRY_TOPICS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-midnight-navy">
                Message *
              </span>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setSubmitted(false);
                }}
                placeholder="Include your institution or registration code if applicable..."
                className="rounded-sm border border-light-outline-variant bg-pure-white px-3 py-2.5 text-body-md text-midnight-navy"
              />
            </label>

            {formError ? (
              <div
                role="alert"
                className="rounded-sm border border-error bg-error/10 p-gutter-md font-body text-body-md text-error"
              >
                {formError}
              </div>
            ) : null}

            {submitted ? (
              <div
                ref={feedbackRef}
                role="status"
                className="rounded-sm border border-success bg-success/10 p-gutter-md font-body text-body-md text-success"
              >
                Your enquiry has been recorded for the Secretariat.{emailNotified ? ' A notification email was sent to the team.' : ' Team email notifications are not configured yet; the enquiry is saved in the staff console.'}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              data-component-type="button"
              className="inline-flex items-center justify-center gap-gutter-sm rounded-sm bg-midnight-navy px-gutter-xl py-3.5 text-pure-white transition-colors hover:bg-navy-80 active:scale-[0.98]"
            >
              <span className="font-label text-label-lg uppercase">
                {submitting ? 'Sending…' : 'Submit Enquiry'}
              </span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                send
              </span>
            </button>
          </form>
        </div>

        {/* Right 6 cols: Policy & Registration FAQ Accordion */}
        <div className="col-span-12 flex flex-col gap-gutter-lg lg:col-span-6">
          <div className="border-b border-border-hairline pb-gutter-md">
            <span className="font-label text-label-sm uppercase text-navy-70">
              Conference Guidelines
            </span>
            <h2 className="font-headline text-headline-lg text-midnight-navy">
              Frequently Asked Questions
            </h2>
          </div>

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
                    <span className="font-headline text-title-md text-midnight-navy">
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
                    <div className="px-gutter-lg pb-gutter-lg">
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {faq.answer}
                      </p>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
