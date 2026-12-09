import { invokeEdgeFunction } from '@/services/edgeFunctions';

export interface RegistrationConfig {
  srm_registration_regex: string | null;
  srm_institutions: string[];
  non_srm_institution_mode: 'FREE_TEXT' | 'SEARCHABLE_LIST';
  non_srm_institutions: string[];
}

export interface PendingRegistration {
  id: string;
  registration_code: string;
  status: 'PENDING';
  amount_paise: number | null;
  reservation_expires_at: string;
}

export async function getRegistrationConfig(): Promise<RegistrationConfig> {
  const result = await invokeEdgeFunction<{ config: RegistrationConfig }>('get-registration-config', {});
  return result.config;
}

export async function sendEmailOtp(email: string, intent: 'registration' | 'login') {
  return invokeEdgeFunction<{ success: boolean; expiresIn: number }>('send-email-otp', { email, intent });
}

export async function verifyEmailOtp(email: string, code: string, intent: 'registration' | 'login') {
  return invokeEdgeFunction<{
    verified: true;
    email: string;
    verificationToken: string;
    authTokenHash: string;
    authTokenType: 'magiclink';
  }>('verify-email-otp', { email, code, intent });
}

export async function createPendingRegistration(input: {
  email: string;
  full_name: string;
  phone: string;
  department: string;
  year_of_study: number | null;
  portfolio_preference: string;
  event_id: string;
  institution_type: 'SRM' | 'NON_SRM';
  institution_name: string;
  srm_registration_number: string | null;
  verification_token: string;
}): Promise<PendingRegistration> {
  const result = await invokeEdgeFunction<{ registration: PendingRegistration }>('create-registration', input);
  return result.registration;
}
