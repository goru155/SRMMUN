export type InstitutionType = 'SRM' | 'NON_SRM';

export type StaffRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'REGISTRATION_TEAM'
  | 'FINANCE_TEAM'
  | 'MARKETING_TEAM';

export type RegistrationStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'FAILED'
  | 'CANCELLED'
  | 'REFUNDED';

export type PaymentStatus =
  | 'CREATED'
  | 'AUTHORIZED'
  | 'CAPTURED'
  | 'FAILED'
  | 'REFUNDED';

export type CommitteeCategory = 'UN' | 'CRISIS' | 'NATIONAL' | '';

export interface SiteSettings {
  id: string;
  festName: string;
  editionLabel: string;
  tagline: string;
  datesLabel: string;
  eventDateIso: string;
  venue: string;
  hostInstitution: string;
  campusAddress: string;
  registrationOpen: boolean;
  contactEmail: string;
  contactPhone: string;
  socialLinks: Record<string, string>;
}

export interface CommitteeItem {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  category: CommitteeCategory;
  categoryLabel: string;
  delegationFormat: string;
  agenda: string;
  rulesOfProcedure: string;
  executiveBoard: string;
  backgroundGuideLabel: string;
  bannerImageUrl: string;
  feePaise: number | null;
  capacity: number | null;
  remainingSpots: number | null;
  registrationOpen: boolean;
  isFeatured: boolean;
  displayOrder: number;
}

export interface ScheduleSession {
  id: string;
  dayNumber: 1 | 2;
  timeRange: string;
  title: string;
  venue: string;
  description: string;
  isFeatured?: boolean;
  isDayEnd?: boolean;
}

export interface SecretariatMember {
  id: string;
  role: string;
  name: string;
  affiliation: string;
  responsibilities: string;
}

export interface SponsorItem {
  id: string;
  name: string;
  tier: 'TITLE' | 'ASSOCIATE';
  tierLabel: string;
  websiteUrl?: string;
  logoUrl?: string;
  statusLabel?: string;
  description?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  publishedAt: string;
}

export interface ParticipantRegistrationView {
  id: string;
  registrationCode: string;
  status: RegistrationStatus;
  fullName: string;
  email: string;
  phone: string;
  institutionType: InstitutionType;
  institutionName: string;
  srmRegistrationNumber?: string | null;
  collegeIdUploaded: boolean;
  emailVerifiedAt: string | null;
  amountPaise: number;
  createdAt: string;
  event: {
    id: string;
    title: string;
    slug: string;
    venue?: string;
    startsAt?: string;
    endsAt?: string;
  };
  payment?: {
    razorpayOrderId: string;
    status: PaymentStatus;
    amountPaise: number;
    currency: string;
  } | null;
  pass?: {
    qrToken: string;
    checkedIn: boolean;
    checkedInAt: string | null;
  } | null;
}
