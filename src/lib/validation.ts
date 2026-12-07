/**
 * Configurable SRM registration-number validation rule.
 *
 * PENDING ORGANIZER CONFIRMATION (Addendum §8):
 * Do NOT hardcode an assumed length (e.g., 15 chars) or prefix.
 * Update this configuration once the organizing team confirms the official convention.
 */
export interface SrmRegNoRuleConfig {
  confirmedByOrganizers: boolean;
  pattern: RegExp | null;
  minLength: number;
  maxLength: number;
  helperText: string;
}

export const SRM_REG_NO_RULE: SrmRegNoRuleConfig = {
  confirmedByOrganizers: false,
  pattern: /^[A-Za-z0-9]+$/,
  minLength: 4,
  maxLength: 32,
  helperText:
    'Enter your official SRM registration number (exact format rule pending final organizer confirmation).',
};

export function validateSrmRegistrationNumber(value: string): {
  valid: boolean;
  error?: string;
} {
  const trimmed = value.trim();
  if (!trimmed) {
    return { valid: false, error: 'SRM registration number is required.' };
  }
  if (
    trimmed.length < SRM_REG_NO_RULE.minLength ||
    trimmed.length > SRM_REG_NO_RULE.maxLength
  ) {
    return {
      valid: false,
      error: `Registration number must be between ${SRM_REG_NO_RULE.minLength} and ${SRM_REG_NO_RULE.maxLength} characters.`,
    };
  }
  if (SRM_REG_NO_RULE.pattern && !SRM_REG_NO_RULE.pattern.test(trimmed)) {
    return {
      valid: false,
      error: 'Registration number contains invalid characters.',
    };
  }
  return { valid: true };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
