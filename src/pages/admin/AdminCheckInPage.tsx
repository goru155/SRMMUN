import { useState } from 'react';
import { QrCheckInWidget } from '@/components/admin/QrCheckInWidget';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function AdminCheckInPage() {
  useDocumentTitle('Staff Console — QR Check-in');
  const [checkedCount, setCheckedCount] = useState(84);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border-hairline bg-pure-white px-gutter-md py-3 lg:px-gutter-lg">
        <div>
          <span className="block font-label text-label-sm uppercase text-navy-70">
            Gate Check-in Progress
          </span>
          <span className="font-headline text-title-lg tabular-nums text-midnight-navy">
            {checkedCount} / 142 Checked In
          </span>
        </div>
        <span className="rounded-sm bg-ice-blue px-2.5 py-1 font-label text-label-sm uppercase text-midnight-navy">
          Gate A
        </span>
      </div>

      <QrCheckInWidget
        initialCheckedCount={checkedCount}
        onCheckedInCountChange={setCheckedCount}
        showScannerFrame
      />
    </div>
  );
}
