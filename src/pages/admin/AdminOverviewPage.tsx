import { useEffect, useRef, useState } from 'react';
import {
  animate,
  EASE_EDITORIAL,
  prefersReducedMotion,
  stagger,
} from '@/animations/motion';
import { QrCheckInWidget } from '@/components/admin/QrCheckInWidget';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function AdminOverviewPage() {
  useDocumentTitle('Staff Console — Overview');
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [checkedInCount, setCheckedInCount] = useState(84);

  useEffect(() => {
    if (prefersReducedMotion() || !gridRef.current) return;
    const cards = gridRef.current.querySelectorAll('.stat-card');
    if (cards.length === 0) return;
    const anim = animate(cards, {
      translateY: [16, 0],
      opacity: [0, 1],
      duration: 480,
      delay: stagger(70),
      ease: EASE_EDITORIAL,
    });
    return () => {
      anim.revert();
    };
  }, []);

  return (
    <div className="flex flex-col gap-gutter-xl">
      <div
        ref={gridRef}
        className="grid grid-cols-1 gap-gutter-lg sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Conference Operational Metrics"
      >
        <div className="stat-card flex flex-col gap-1 rounded-sm border border-border-hairline bg-pure-white p-gutter-lg">
          <span className="font-label text-label-sm uppercase text-navy-70">
            Confirmed Delegates
          </span>
          <span className="font-headline text-headline-md tabular-nums text-midnight-navy">
            142 / 300
          </span>
          <span className="font-label text-label-sm text-slate-accessible">
            Atomic capacity active
          </span>
        </div>

        <div className="stat-card flex flex-col gap-1 rounded-sm border border-border-hairline bg-pure-white p-gutter-lg">
          <span className="font-label text-label-sm uppercase text-navy-70">
            Non-SRM IDs Pending
          </span>
          <span className="font-headline text-headline-md tabular-nums text-midnight-navy">
            7
          </span>
          <span className="font-label text-label-sm text-slate-accessible">
            Private bucket signed preview
          </span>
        </div>

        <div className="stat-card flex flex-col gap-1 rounded-sm border border-border-hairline bg-pure-white p-gutter-lg">
          <span className="font-label text-label-sm uppercase text-navy-70">
            QR Checked-In
          </span>
          <span className="font-headline text-headline-md tabular-nums text-midnight-navy">
            {checkedInCount}
          </span>
          <span className="font-label text-label-sm text-slate-accessible">
            Single-use opaque tokens
          </span>
        </div>

        <div className="stat-card flex flex-col gap-1 rounded-sm border border-border-hairline bg-pure-white p-gutter-lg">
          <span className="font-label text-label-sm uppercase text-navy-70">
            Captured Revenue
          </span>
          <span className="font-headline text-headline-md tabular-nums text-midnight-navy">
            INR [Ledger]
          </span>
          <span className="font-label text-label-sm text-slate-accessible">
            Razorpay webhook verified
          </span>
        </div>
      </div>

      <QrCheckInWidget
        initialCheckedCount={checkedInCount}
        onCheckedInCountChange={setCheckedInCount}
        showScannerFrame={false}
      />
    </div>
  );
}
