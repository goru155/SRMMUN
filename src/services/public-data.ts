import { requireSupabase } from '@/services/supabase';
import type { AnnouncementItem, CommitteeCategory, CommitteeItem, ScheduleSession, SiteSettings, SponsorItem } from '@/types';

// Database event fields used to build the richer card shape expected by the UI.
type EventRow = {
  id: string;
  title: string;
  slug: string;
  description: string;
  eligibility: string | null;
  category: string;
  rules: string | null;
  banner_image_path: string | null;
  fee_paise: number | null;
  capacity: number | null;
  registration_open: boolean;
  is_featured: boolean;
  display_order: number;
};

/** Fetches only published events; RLS also prevents drafts from reaching public visitors. */
export async function getPublishedEvents(): Promise<CommitteeItem[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('events')
    .select('id,title,slug,description,eligibility,category,rules,banner_image_path,fee_paise,capacity,registration_open,is_featured,display_order')
    .eq('is_published', true)
    .order('display_order', { ascending: true });
  if (error) throw error;
  // Translate database column names into the camelCase fields used by React pages.
  return ((data ?? []) as EventRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    slug: row.slug,
    shortDescription: row.description || row.eligibility || '',
    // The UI supports these three categories; unexpected database text falls back to UN.
    category: (row.category === '' ? '' : (['UN', 'CRISIS', 'NATIONAL'].includes(row.category) ? row.category : 'UN')) as CommitteeCategory,
    categoryLabel: row.category,
    delegationFormat: '',
    agenda: row.description || row.eligibility || '',
    rulesOfProcedure: row.rules ?? '',
    executiveBoard: '',
    backgroundGuideLabel: '',
    bannerImageUrl: row.banner_image_path ?? '',
    feePaise: row.fee_paise,
    capacity: row.capacity,
    remainingSpots: row.capacity,
    registrationOpen: row.registration_open,
    isFeatured: row.is_featured,
    displayOrder: row.display_order,
  }));
}

/** Reads the project's one-row settings record and converts it for the website. */
export async function getSiteSettings(): Promise<SiteSettings> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('site_settings')
    .select('id,fest_name,edition,tagline,event_date,venue,registration_open,contact_email,contact_phone,social_links')
    .eq('singleton', true)
    .single();
  if (error) throw error;
  // The database has no hostInstitution/campusAddress columns, so callers use local defaults for them.
  return {
    id: data.id,
    festName: data.fest_name,
    editionLabel: data.edition ?? '',
    tagline: data.tagline,
    datesLabel: data.event_date ? new Date(data.event_date).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }) : '',
    eventDateIso: data.event_date ?? '',
    venue: data.venue,
    hostInstitution: '',
    campusAddress: '',
    registrationOpen: data.registration_open,
    contactEmail: data.contact_email ?? '',
    contactPhone: data.contact_phone ?? undefined,
    socialLinks: (data.social_links ?? {}) as Record<string, string>,
  };
}

/** Reads schedule entries attached to published events and formats India-local display times. */
export async function getPublicSchedule(): Promise<ScheduleSession[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('event_schedule')
    .select('id,event_id,venue,starts_at,ends_at,events!inner(title,description,is_published)')
    .eq('events.is_published', true)
    .order('starts_at', { ascending: true });
  if (error) throw error;
  const rows = data ?? [];
  // The existing schedule page is designed for two days, so dates map to Day 1 or Day 2.
  const days = [...new Set(rows.map((row) => new Date(row.starts_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })))];
  return rows.map((row) => {
    // PostgREST may type a related row as either an object or a one-item array.
    const event = Array.isArray(row.events) ? row.events[0] : row.events;
    const start = new Date(row.starts_at);
    const end = new Date(row.ends_at);
    const dayKey = start.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    return {
      id: row.id,
      dayNumber: (Math.min(2, days.indexOf(dayKey) + 1) || 1) as 1 | 2,
      timeRange: `${start.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })} — ${end.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })} IST`,
      title: event?.title ?? 'Scheduled session',
      venue: row.venue,
      description: event?.description ?? '',
    };
  });
}

/** Returns active sponsors, mapped into the card fields used by the public site. */
export async function getActiveSponsors(): Promise<SponsorItem[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('sponsors')
    .select('id,name,tier,website_url,logo_path,description')
    .eq('is_active', true)
    .order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => {
    // The page only has two display groups; any non-title tier uses the associate card style.
    const isTitle = row.tier.toUpperCase() === 'TITLE';
    return {
      id: row.id,
      name: row.name,
      tier: isTitle ? 'TITLE' : 'ASSOCIATE',
      tierLabel: row.tier,
      websiteUrl: row.website_url ?? undefined,
      logoUrl: row.logo_path ?? undefined,
      description: row.description ?? undefined,
    };
  });
}

/** Returns announcements whose publication time has arrived, newest first. */
export async function getPublishedAnnouncements(): Promise<AnnouncementItem[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('announcements')
    .select('id,title,content,published_at')
    .eq('published', true)
    .not('published_at', 'is', null)
    .lte('published_at', new Date().toISOString())
    .order('published_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    content: row.content,
    publishedAt: row.published_at ?? '',
  }));
}
