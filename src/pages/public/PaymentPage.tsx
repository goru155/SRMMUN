import { Link } from 'react-router-dom';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function PaymentPage() {
  useDocumentTitle('Payment Checkout');

  return (
    <section className="mx-auto max-w-[960px] px-gutter-md py-section lg:px-gutter-lg">
      <div className="flex flex-col gap-gutter-lg rounded-sm border border-antique-gold/50 bg-midnight-navy p-gutter-xl text-pure-white">
        <div className="flex items-center justify-between border-b border-antique-gold/25 pb-gutter-md">
          <div>
            <span className="font-label text-label-md uppercase text-antique-gold">
              Razorpay Standard Checkout
            </span>
            <h1 className="font-headline text-headline-lg text-pure-white">
              Delegate Fee Settlement
            </h1>
          </div>
          <span
            className="material-symbols-outlined text-headline-lg text-antique-gold"
            aria-hidden="true"
          >
            lock
          </span>
        </div>

        <p className="font-body text-body-md text-ice-blue">
          Payment order creation is gated server-side by verified Email OTP
          status (<code className="text-antique-gold">email_verified_at</code>)
          and authoritative database council pricing. Live Razorpay checkout and
          webhook verification are connected in Milestone 5.
        </p>

        <div className="flex flex-wrap gap-gutter-md">
          <Link
            to="/register"
            className="rounded-sm bg-antique-gold px-gutter-lg py-3 font-label text-label-lg uppercase text-midnight-navy transition-colors hover:bg-gold-tint"
          >
            Start / Resume Registration →
          </Link>
          <Link
            to="/dashboard"
            className="rounded-sm border border-antique-gold/60 px-gutter-lg py-3 font-label text-label-lg uppercase text-pure-white transition-colors hover:bg-navy-80"
          >
            Check Status in Dashboard
          </Link>
        </div>
      </div>
    </section>
  );
}
