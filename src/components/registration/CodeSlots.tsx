import { useEffect, useRef, useState } from 'react';
import { OTP_POLICY } from '@/lib/constants';

export type CodeSlotsStatus =
  | 'idle'
  | 'verifying'
  | 'success'
  | 'error'
  | 'expired';

export interface CodeSlotsProps {
  digits: string[];
  onChange: (nextDigits: string[]) => void;
  length?: number;
  status?: CodeSlotsStatus;
  statusMessage?: string | null;
  disabled?: boolean;
  autoFocus?: boolean;
  compact?: boolean;
  ariaLabel?: string;
  onResendRequest?: () => void;
  resendCooldownSeconds?: number;
}

/**
 * Reusable CodeSlots OTP input (React Bits CodeSlots pattern).
 * Supports direct digit input, paste, Backspace/Delete, Arrow/Home/End navigation,
 * mobile numeric keyboard, and idle/verifying/success/error/expired visual states.
 * Never auto-verifies on completion; verification remains controlled by parent flow.
 */
export function CodeSlots({
  digits,
  onChange,
  length = OTP_POLICY.length,
  status = 'idle',
  statusMessage = null,
  disabled = false,
  autoFocus = false,
  compact = false,
  ariaLabel = `${length}-digit OTP Code Slots`,
  onResendRequest,
  resendCooldownSeconds = 0,
}: CodeSlotsProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const isLocked = disabled || status === 'verifying' || status === 'success';

  const normalizedDigits = Array.from(
    { length },
    (_, idx) => digits[idx] ?? '',
  );

  useEffect(() => {
    if (!autoFocus || isLocked) return;
    const firstEmpty = normalizedDigits.findIndex((d) => !d);
    const targetIdx = firstEmpty === -1 ? length - 1 : firstEmpty;
    inputRefs.current[targetIdx]?.focus();
    // Focus only on mount or when autoFocus explicitly turns true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFocus]);

  const focusSlot = (index: number) => {
    const clamped = Math.max(0, Math.min(length - 1, index));
    inputRefs.current[clamped]?.focus();
  };

  const handleDigitChange = (index: number, raw: string) => {
    if (isLocked) return;
    const cleaned = raw.replace(/[^0-9]/g, '');

    if (cleaned.length > 1) {
      const next = [...normalizedDigits];
      for (let offset = 0; offset < cleaned.length && index + offset < length; offset++) {
        next[index + offset] = cleaned[offset];
      }
      onChange(next);
      focusSlot(Math.min(length - 1, index + cleaned.length));
      return;
    }

    const digit = cleaned.slice(0, 1);
    const next = [...normalizedDigits];
    next[index] = digit;
    onChange(next);

    if (digit && index < length - 1) {
      focusSlot(index + 1);
    }
  };

  const handleKeyDown = (
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (isLocked) return;

    if (event.key === 'Backspace') {
      if (normalizedDigits[index]) {
        event.preventDefault();
        const next = [...normalizedDigits];
        next[index] = '';
        onChange(next);
      } else if (index > 0) {
        event.preventDefault();
        const next = [...normalizedDigits];
        next[index - 1] = '';
        onChange(next);
        focusSlot(index - 1);
      }
      return;
    }

    if (event.key === 'Delete') {
      event.preventDefault();
      const next = [...normalizedDigits];
      next[index] = '';
      onChange(next);
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusSlot(index - 1);
      return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusSlot(index + 1);
      return;
    }

    if (event.key === 'Home') {
      event.preventDefault();
      focusSlot(0);
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      focusSlot(length - 1);
    }
  };

  const handlePaste = (
    index: number,
    event: React.ClipboardEvent<HTMLInputElement>,
  ) => {
    if (isLocked) return;
    const pasted = event.clipboardData
      .getData('text')
      .replace(/[^0-9]/g, '')
      .slice(0, length);
    if (!pasted) return;

    event.preventDefault();
    const startIdx = pasted.length >= length ? 0 : index;
    const next = [...normalizedDigits];
    for (let offset = 0; offset < pasted.length && startIdx + offset < length; offset++) {
      next[startIdx + offset] = pasted[offset];
    }
    onChange(next);
    focusSlot(Math.min(length - 1, startIdx + pasted.length - 1));
  };

  const statusLabel =
    status === 'verifying'
      ? 'Verifying code…'
      : status === 'success'
        ? 'Code verified'
        : status === 'expired'
          ? 'Verification code expired'
          : status === 'error'
            ? 'Invalid or incomplete code'
            : null;

  return (
    <div className="flex flex-col gap-gutter-sm">
      <div
        role="group"
        aria-label={ariaLabel}
        className={`code-slots-group is-${status}${
          compact ? ' grid grid-cols-6 gap-1.5 sm:gap-2' : ' flex flex-wrap items-center gap-gutter-sm'
        }`}
      >
        {normalizedDigits.map((digit, index) => {
          const isFocused = focusedIndex === index;
          const isFilled = digit.length === 1;
          return (
            <div
              key={index}
              className={`code-slot-cell relative ${
                compact ? 'w-full' : 'w-11 sm:w-12'
              }${isFilled ? ' is-filled' : ''}${isFocused ? ' is-focused' : ''}`}
            >
              <input
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                maxLength={length}
                disabled={isLocked}
                aria-label={`OTP digit ${index + 1} of ${length}`}
                aria-invalid={status === 'error' || status === 'expired'}
                value={digit}
                onFocus={(e) => {
                  setFocusedIndex(index);
                  e.currentTarget.select();
                }}
                onBlur={() => setFocusedIndex((prev) => (prev === index ? null : prev))}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={(e) => handlePaste(index, e)}
                className={`code-slot-input w-full rounded-sm border bg-pure-white text-center font-headline text-midnight-navy caret-antique-gold transition-all focus:outline-none ${
                  compact
                    ? 'h-11 text-title-lg'
                    : 'h-12 text-headline-md sm:h-14'
                } ${
                  status === 'error' || status === 'expired'
                    ? 'border-error bg-error/5 text-error'
                    : status === 'success'
                      ? 'border-success bg-success/5 text-success'
                      : status === 'verifying'
                        ? 'border-antique-gold bg-light-surface opacity-75'
                        : isFocused
                          ? 'border-antique-gold ring-2 ring-antique-gold/35'
                          : isFilled
                            ? 'border-midnight-navy bg-ice-blue/25'
                            : 'border-border-hairline hover:border-navy-70'
                }`}
              />
              {isFocused && !isFilled && !isLocked ? (
                <span className="code-slot-caret" aria-hidden="true" />
              ) : null}
            </div>
          );
        })}
      </div>

      {statusLabel || statusMessage ? (
        <div
          role={status === 'error' || status === 'expired' ? 'alert' : 'status'}
          aria-live="polite"
          className={`flex flex-wrap items-center justify-between gap-2 font-body text-label-sm ${
            status === 'error' || status === 'expired'
              ? 'text-error'
              : status === 'success'
                ? 'text-success'
                : 'text-navy-70'
          }`}
        >
          <span>{statusMessage ?? statusLabel}</span>
          {status === 'expired' && onResendRequest ? (
            <button
              type="button"
              disabled={resendCooldownSeconds > 0}
              onClick={onResendRequest}
              className={`font-label text-label-sm uppercase text-midnight-navy underline ${
                resendCooldownSeconds > 0 ? 'cursor-not-allowed opacity-50' : ''
              }`}
            >
              {resendCooldownSeconds > 0
                ? `Resend in ${resendCooldownSeconds}s`
                : 'Send Fresh Code'}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
