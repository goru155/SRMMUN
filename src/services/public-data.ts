import { requireSupabase } from '@/services/supabase';
import type { EventSummary, SiteSettings } from '@/types';

type EventRow = {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  banner_image_path: string | null;
  fee_paise: number;
  capacity: number | null;
  registration_open: boolean;
  is_featured: boolean;
  display_order: number;
};

export async function getPublishedEvents(): Promise<EventSummary[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('events')
    .select('id,title,slug,description,category,banner_image_path,fee_paise,capacity,registration_open,is_featured,display_order')
    .eq('is_published', true)
    .order('display_order', { ascending: true });
  if (error) throw error;
  return ((data ?? []) as EventRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    slug: row.slug,
    shortDescription: row.description,
    category: row.category,
    bannerImageUrl: row.banner_image_path ?? undefined,
    feePaise: row.fee_paise,
    capacity: row.capacity ?? 0,
    registrationOpen: row.registration_open,
    isFeatured: row.is_featured,
    displayOrder: row.display_order,
  }));
}

export async function getSiteSettings(): Promise<SiteSettings> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('site_settings')
    .select('id,fest_name,edition,tagline,event_date,venue,registration_open,contact_email,contact_phone,social_links')
    .eq('singleton', true)
    .single();
  if (error) throw error;
  return {
    id: data.id,
    festName: data.fest_name,
    editionYear: data.edition ?? '',
    tagline: data.tagline,
    eventDateIso: data.event_date ?? '',
    venue: data.venue,
    registrationOpen: data.registration_open,
    contactEmail: data.contact_email ?? '',
    contactPhone: data.contact_phone ?? undefined,
    socialLinks: (data.social_links ?? {}) as Record<string, string>,
  };
}
