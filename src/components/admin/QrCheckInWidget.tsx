import { useEffect, useRef, useState } from 'react';
import { animate, prefersReducedMotion } from '@/animations/motion';

export interface QrCheckInWidgetProps {
  onCheckedInCountChange?: (newCount: number) => void;
  initialCheckedCount?: number;
  showScannerFrame?: boolean;
}

interface ScanFeedItem {
  id: string;
  token: string;
  label: string;
  tone: 'success' | 'warning';
}

export function QrCheckInWidget({
  onCheckedInCountChange,
  initialCheckedCount = 84,
  showScannerFrame = true,
}: QrCheckInWidgetProps) {
  const scanlineRef = useRef<HTMLDivElement | null>(null);

  const [tokenInput, setTokenInput] = useState('SRMMUN-PASS-8F3A9C');
  const [echoToken, setEchoToken] = useState('SRMMUN-PASS-8F3A9C');
  const [redeemedTokens, setRedeemedTokens] = useState<Record<string, boolean>>({
    'SRMMUN-PASS-7D11B0': true,
  });
  const [statusState, setStatusState] = useState<
    'READY' | 'CONFIRMED' | 'DUPLICATE'
  >('READY');
  const [checkedCount, setCheckedCount] = useState(initialCheckedCount);
  const [scanFeed, setScanFeed] = useState<ScanFeedItem[]>([
    {
      id: 'init-1',
      token: 'SRMMUN-PASS-7D11B0',
      label: 'Checked In • Gate A',
      tone: 'success',
    },
  ]);

  useEffect(() => {
    if (!showScannerFrame || prefersReducedMotion() || !scanlineRef.current) {
      return;
    }
    const anim = animate(scanlineRef.current, {
      translateY: [0, 120],
      duration: 1800,
      alternate: true,
      loop: true,
    });
    return () => {
      anim.revert();
    };
  }, [showScannerFrame]);

  const handleVerify = () => {
    const cleanToken =
      tokenInput.trim().toUpperCase() || 'SRMMUN-PASS-8F3A9C';
    setEchoToken(cleanToken);

    if (!redeemedTokens[cleanToken]) {
      const nextCount = checkedCount + 1;
      setRedeemedTokens((prev) => ({ ...prev, [cleanToken]: true }));
      setCheckedCount(nextCount);
      onCheckedInCountChange?.(nextCount);
      setStatusState('CONFIRMED');
      setScanFeed((prev) => [
        {
          id: `${cleanToken}-${Date.now()}`,
          token: cleanToken,
          label: 'Checked In • Just Now',
          tone: 'success',
        },
        ...prev,
      ]);
    } else {
      setStatusState('DUPLICATE');
      setScanFeed((prev) => [
        {
          id: `${cleanToken}-dup-${Date.now()}`,
          token: cleanToken,
          label: 'Duplicate Blocked',
          tone: 'warning',
        },
        ...prev,
      ]);
    }
  };

  const handleReset = () => {
    setRedeemedTokens({ 'SRMMUN-PASS-7D11B0': true });
    setStatusState('READY');
    setEchoToken(tokenInput.trim().toUpperCase() || 'SRMMUN-PASS-8F3A9C');
  };

  return (
    <div className="grid grid-cols-12 items-start gap-gutter-xl">
      <div className="col-span-12 flex flex-col gap-gutter-lg rounded-sm border border-border-hairline bg-pure-white p-gutter-md lg:col-span-6 lg:p-gutter-xl">
        <div className="flex items-center justify-between border-b border-border-hairline pb-gutter-md">
          <div>
            <span className="font-label text-label-sm uppercase text-navy-70">
              Edge Function: check-in-participant
            </span>
            <h2 className="font-headline text-headline-md text-midnight-navy">
              Gate QR Verification
            </h2>
          </div>
          <span
            className="material-symbols-outlined text-headline-lg text-navy-70"
            aria-hidden="true"
          >
            qr_code_scanner
          </span>
        </div>

        {showScannerFrame ? (
          <div className="relative flex h-40 flex-col items-center justify-center gap-2 overflow-hidden rounded-sm border border-antique-gold/50 bg-navy-80">
            <span
              className="absolute top-3 left-3 h-5 w-5 border-t-2 border-l-2 border-antique-gold"
              aria-hidden="true"
            />
            <span
              className="absolute top-3 right-3 h-5 w-5 border-t-2 border-r-2 border-antique-gold"
              aria-hidden="true"
            />
            <span
              className="absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 border-antique-gold"
              aria-hidden="true"
            />
            <span
              className="absolute right-3 bottom-3 h-5 w-5 border-r-2 border-b-2 border-antique-gold"
              aria-hidden="true"
            />
            <div
              ref={scanlineRef}
              className="absolute inset-x-4 top-4 h-0.5 bg-antique-gold opacity-90"
              aria-hidden="true"
            />
            <span
              className="material-symbols-outlined text-display-md text-ice-blue"
              aria-hidden="true"
            >
              qr_code_2
            </span>
            <span className="font-label text-label-sm uppercase text-ice-blue">
              Align Delegate QR Pass
            </span>
          </div>
        ) : null}

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-midnight-navy">
            Opaque Pass Token (or Manual Registration Code)
          </span>
          <div className="flex flex-col gap-gutter-sm sm:flex-row sm:items-center">
            <input
              type="text"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              className="flex-1 rounded-sm border border-light-outline-variant px-3 py-2.5 text-body-md uppercase tabular-nums text-midnight-navy"
            />
            <button
              type="button"
              onClick={handleVerify}
              data-component-type="button"
              className="rounded-sm bg-midnight-navy px-gutter-lg py-2.5 font-label text-label-lg uppercase text-pure-white transition-colors hover:bg-navy-80"
            >
              Verify Pass
            </button>
          </div>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="font-body text-body-md text-light-on-surface-variant">
            Tokens are validated server-side against{' '}
            <code className="font-medium text-midnight-navy">
              participant_passes
            </code>
            . Duplicate scans are flagged immediately.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="shrink-0 font-label text-label-sm uppercase text-navy-70 underline hover:text-midnight-navy"
          >
            Reset Gate
          </button>
        </div>
      </div>

      <div className="col-span-12 flex flex-col gap-gutter-md lg:col-span-6">
        <div className="flex flex-col gap-gutter-md rounded-sm border border-antique-gold/50 bg-midnight-navy p-gutter-md text-pure-white lg:p-gutter-xl">
          <span className="font-label text-label-sm uppercase text-antique-gold">
            Verification Result
          </span>
          <div className="flex flex-col gap-gutter-sm border-t border-antique-gold/30 pt-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`rounded-sm px-3 py-1 font-label text-label-md uppercase ${
                  statusState === 'DUPLICATE'
                    ? 'bg-warning text-on-warning'
                    : 'bg-success text-on-success'
                }`}
              >
                {statusState === 'READY'
                  ? 'READY TO VERIFY'
                  : statusState === 'CONFIRMED'
                    ? 'CHECK-IN CONFIRMED'
                    : 'ALREADY CHECKED IN'}
              </span>
              <span className="font-label text-label-md tabular-nums text-ice-blue">
                {echoToken}
              </span>
            </div>

            <h3 className="font-headline text-headline-md text-pure-white">
              [Delegate Name] • [Council]
            </h3>
            <p className="font-body text-body-md text-ice-blue">
              {statusState === 'READY'
                ? 'SRMIST Delhi-NCR • Payment: CAPTURED • Entry: Not Yet Checked In'
                : statusState === 'CONFIRMED'
                  ? 'SRMIST Delhi-NCR • Payment: CAPTURED • Checked in atomically just now'
                  : 'Duplicate scan blocked • Single-use opaque pass already redeemed'}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 rounded-sm border border-border-hairline bg-pure-white p-gutter-md">
          <span className="font-label text-label-sm uppercase text-navy-70">
            Recent Gate Scan Feed
          </span>
          <ul className="divide-y divide-border-hairline text-body-md">
            {scanFeed.slice(0, 6).map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 py-1.5"
              >
                <span className="tabular-nums text-midnight-navy">
                  {item.token}
                </span>
                <span
                  className={`font-label text-label-sm uppercase ${
                    item.tone === 'success' ? 'text-success' : 'text-warning'
                  }`}
                >
                  {item.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
