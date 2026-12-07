import { Link } from 'react-router-dom';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function ConfirmationPage() {
  useDocumentTitle('Registration Confirmed');

  return (
    <section className="mx-auto max-w-[960px] px-gutter-md py-section lg:px-gutter-lg">
      <div className="flex flex-col gap-gutter-lg rounded-sm border-2 border-antique-gold bg-pure-white p-gutter-xl">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-border-hairline pb-gutter-md">
          <div>
            <span className="font-label text-label-md uppercase text-success">
              Confirmation &amp; Entry Pass
            </span>
            <h1 className="font-headline text-headline-lg text-midnight-navy">
              Official Delegate Pass Issued
            </h1>
          </div>
          <span className="rounded-sm border border-antique-gold px-3 py-1 font-label text-label-lg tabular-nums text-midnight-navy">
            [SRMMUN-2026-XXX]
          </span>
        </div>

        <p className="font-body text-body-md text-light-on-surface-variant">
          Once payment is captured and verified server-side, your unique
          registration code, receipt summary, and opaque QR entry pass are
          issued here and saved to your Delegate Dashboard.
        </p>

        <div className="flex flex-wrap gap-gutter-md">
          <Link
            to="/dashboard"
            className="rounded-sm bg-midnight-navy px-gutter-xl py-3 font-label text-label-lg uppercase text-pure-white transition-colors hover:bg-navy-80"
          >
            Open Delegate Dashboard →
          </Link>
          <Link
            to="/faq"
            className="rounded-sm border border-border-hairline bg-light-surface px-gutter-xl py-3 font-label text-label-lg uppercase text-midnight-navy hover:border-antique-gold"
          >
            Refund &amp; Check-in Policy
          </Link>
        </div>
      </div>
    </section>
  );
}
