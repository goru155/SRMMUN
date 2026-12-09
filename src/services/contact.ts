import { invokeEdgeFunction } from '@/services/edgeFunctions';

export async function submitContactEnquiry(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
  enquiry_type: string;
  website: string;
}): Promise<{ enquiryId: string; emailNotified: boolean }> {
  const data = await invokeEdgeFunction<{
    success: boolean;
    enquiryId: string;
    emailNotified: boolean;
    error?: string;
  }>('submit-contact-enquiry', input);
  if (!data?.success) throw new Error(data?.error ?? 'The enquiry could not be saved.');
  return { enquiryId: data.enquiryId, emailNotified: data.emailNotified };
}
