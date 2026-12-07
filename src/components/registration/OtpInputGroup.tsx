import { useRef } from 'react';

export interface OtpInputGroupProps {
  digits: string[];
  onChange: (nextDigits: string[]) => void;
  ariaLabel?: string;
  compact?: boolean;
}

export function OtpInputGroup({
  digits,
  onChange,
  ariaLabel = '6-digit OTP Input',
  compact = false,
}: OtpInputGroupProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const handleDigitChange = (index: number, raw: string) => {
    const clean = raw.replace(/[^0-9]/g, '').slice(0, 1);
    const next = [...digits];
    next[index] = clean;
    onChange(next);

    if (clean && index < digits.length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData
      .getData('text')
      .replace(/[^0-9]/g, '')
      .slice(0, digits.length);
    if (pasted.length === 0) return;

    event.preventDefault();
    const next = digits.map((_, idx) => pasted[idx] ?? '');
    onChange(next);
    const focusIndex = Math.min(pasted.length - 1, digits.length - 1);
    inputRefs.current[focusIndex]?.focus();
  };

  return (
    <div
      className={
        compact
          ? 'grid grid-cols-6 gap-1.5 sm:gap-2'
          : 'flex flex-wrap items-center gap-gutter-sm'
      }
      aria-label={ariaLabel}
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          maxLength={1}
          inputMode="numeric"
          aria-label={`OTP digit ${index + 1}`}
          value={digit}
          onChange={(e) => handleDigitChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          className={
            compact
              ? 'h-11 w-full rounded-sm border border-midnight-navy bg-pure-white text-center font-headline text-title-lg text-midnight-navy focus:ring-1 focus:ring-antique-gold'
              : 'h-12 w-11 rounded-sm border border-midnight-navy bg-pure-white text-center font-headline text-headline-md text-midnight-navy focus:ring-1 focus:ring-antique-gold sm:h-14 sm:w-12'
          }
        />
      ))}
    </div>
  );
}
