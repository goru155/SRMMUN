import { APP_TIMEZONE } from './constants';

/**
 * Formats integer paise (INR minor units) into a human-readable currency string.
 */
export function formatPaiseToINR(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

/**
 * Formats a UTC ISO timestamp in the fest's configured local timezone.
 */
export function formatUtcToEventTime(
  utcIso: string,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: 'medium',
    timeStyle: 'short',
  },
): string {
  const date = new Date(utcIso);
  if (Number.isNaN(date.getTime())) {
    return utcIso;
  }
  return new Intl.DateTimeFormat('en-IN', {
    ...options,
    timeZone: APP_TIMEZONE,
  }).format(date);
}
