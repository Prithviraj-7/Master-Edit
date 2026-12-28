import { supabase, supabaseAnonKey, supabaseUrl } from './supabase';
import { isBlockedSocialOrWhatsAppUrl } from './media';
import {
  DEFAULT_SITE_SETTINGS,
  INITIAL_AD_SLOTS,
  INITIAL_PROJECTS,
  INITIAL_SERVICES,
} from '../db/seed-data';
import type {
  AdSlotItem,
  ContactMessageItem,
  ProjectItem,
  PublicBootstrapResponse,
  ServiceItem,
  SiteSettingsItem,
} from '../types';

export const MEDIA_BUCKET = 'media';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

// ---------------------------------------------------------------------------
// Row mappers (snake_case Postgres <-> camelCase UI)
// ---------------------------------------------------------------------------

function mapProjectRow(row: Record<string, unknown>): ProjectItem {
  return {
    id: Number(row.id),
    slug: String(row.slug ?? ''),
    title: String(row.title ?? ''),
    category: String(row.category ?? 'Reels'),
    clientName: String(row.client_name ?? ''),
    duration: String(row.duration ?? '0:30'),
    summary: String(row.summary ?? ''),
    thumbnailUrl: String(row.thumbnail_url ?? ''),
    videoUrl: String(row.video_url ?? ''),
    visualTheme: String(row.visual_theme ?? 'violet-cinema'),
    aspectRatio: String(row.aspect_ratio ?? '4:3'),
    isFeatured: Boolean(row.is_featured),
    displayOrder: Number(row.display_order ?? 0),
    createdAt: row.created_at ? String(row.created_at) : undefined,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapServiceRow(row: Record<string, unknown>): ServiceItem {
  return {
    id: Number(row.id),
    title: String(row.title ?? ''),
    icon: String(row.icon ?? 'film'),
    description: String(row.description ?? ''),
    deliverable: String(row.deliverable ?? ''),
    displayOrder: Number(row.display_order ?? 0),
    isActive: row.is_active !== false,
  };
}

function mapAdSlotRow(row: Record<string, unknown>): AdSlotItem {
  return {
    id: Number(row.id),
    slotKey: String(row.slot_key ?? ''),
    slotNumber: Number(row.slot_number ?? 0),
    name: String(row.name ?? ''),
    placementDescription: String(row.placement_description ?? ''),
    formatLabel: String(row.format_label ?? 'Banner 728 × 90'),
    widthHint: Number(row.width_hint ?? 728),
    heightHint: Number(row.height_hint ?? 90),
    isEnabled: row.is_enabled !== false,
    embedCode: String(row.embed_code ?? ''),
    adLinkUrl: String(row.ad_link_url ?? ''),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapMessageRow(row: Record<string, unknown>): ContactMessageItem {
  return {
    id: Number(row.id),
    name: String(row.name ?? ''),
    email: String(row.email ?? ''),
    projectType: String(row.project_type ?? ''),
    message: String(row.message ?? ''),
    status: String(row.status ?? 'new'),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapSettingsRow(row: Record<string, unknown>): SiteSettingsItem {
  return {
    id: Number(row.id),
    key: String(row.key ?? 'main'),
    brandName: String(row.brand_name ?? DEFAULT_SITE_SETTINGS.brandName),
    heroHeading: String(row.hero_heading ?? DEFAULT_SITE_SETTINGS.heroHeading),
    heroSubtitle: String(row.hero_subtitle ?? DEFAULT_SITE_SETTINGS.heroSubtitle),
    aboutHeading: String(row.about_heading ?? DEFAULT_SITE_SETTINGS.aboutHeading),
    aboutDescription: String(row.about_description ?? DEFAULT_SITE_SETTINGS.aboutDescription),
    creatorName: String(row.creator_name ?? DEFAULT_SITE_SETTINGS.creatorName),
    creatorRole: String(row.creator_role ?? DEFAULT_SITE_SETTINGS.creatorRole),
    creatorPhotoUrl: String(row.creator_photo_url ?? DEFAULT_SITE_SETTINGS.creatorPhotoUrl),
    contactHeading: String(row.contact_heading ?? DEFAULT_SITE_SETTINGS.contactHeading),
    contactEmail: String(row.contact_email ?? DEFAULT_SITE_SETTINGS.contactEmail),
    whatsappNumber: String(row.whatsapp_number ?? ''),
    whatsappMessage: String(row.whatsapp_message ?? ''),
    instagramUrl: String(row.instagram_url ?? DEFAULT_SITE_SETTINGS.instagramUrl),
    youtubeUrl: String(row.youtube_url ?? DEFAULT_SITE_SETTINGS.youtubeUrl),
    twitterUrl: String(row.twitter_url ?? DEFAULT_SITE_SETTINGS.twitterUrl),
    footerDescription: String(row.footer_description ?? DEFAULT_SITE_SETTINGS.footerDescription),
    copyrightText: String(row.copyright_text ?? DEFAULT_SITE_SETTINGS.copyrightText),
  };
}

function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return `${base || 'project'}-${Date.now().toString(36).slice(-5)}`;
}

// ---------------------------------------------------------------------------
// Public read & contact submission
// ---------------------------------------------------------------------------

export async function fetchPublicBootstrap(): Promise<PublicBootstrapResponse> {
  const [settingsRes, servicesRes, projectsRes, adSlotsRes] = await Promise.all([
    supabase.from('site_settings').select('*').eq('key', 'main').maybeSingle(),
    supabase
      .from('services')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('id', { ascending: true }),
    supabase
      .from('projects')
      .select('*')
      .order('display_order', { ascending: true })
      .order('id', { ascending: true }),
    supabase
      .from('ad_slots')
      .select('*')
      .order('slot_number', { ascending: true }),
  ]);

  const settings = settingsRes.data
    ? mapSettingsRow(settingsRes.data as Record<string, unknown>)
    : { ...DEFAULT_SITE_SETTINGS };

  const services =
    Array.isArray(servicesRes.data) && servicesRes.data.length > 0
      ? servicesRes.data.map((r) => mapServiceRow(r as Record<string, unknown>))
      : INITIAL_SERVICES.map((s, i) => ({ id: i + 1, ...s }));

  const projects =
    Array.isArray(projectsRes.data) && projectsRes.data.length > 0
      ? projectsRes.data.map((r) => mapProjectRow(r as Record<string, unknown>))
      : INITIAL_PROJECTS.map((p, i) => ({ id: i + 1, ...p }));

  const adSlots =
    Array.isArray(adSlotsRes.data) && adSlotsRes.data.length > 0
      ? adSlotsRes.data
          .map((r) => mapAdSlotRow(r as Record<string, unknown>))
          .filter((slot) => slot.slotKey !== 'header-top-banner')
          .map((slot, index) => ({ ...slot, slotNumber: index + 1 }))
      : INITIAL_AD_SLOTS.map((a, i) => ({ id: i + 1, ...a }));

  return { settings, services, projects, adSlots };
}

export async function submitContactMessage(input: {
  name: string;
  email: string;
  projectType: string;
  message: string;
  website?: string;
  formLoadedAt?: number;
}): Promise<void> {
  // Honeypot anti-spam check
  if (input.website && input.website.trim().length > 0) {
    return;
  }
  // Minimum human fill time check
  if (input.formLoadedAt && Date.now() - input.formLoadedAt < 1500) {
    throw new Error('Please take a moment to complete the form before submitting.');
  }

  const name = input.name.trim();
  const email = input.email.trim();
  const projectType = input.projectType.trim();
  const message = input.message.trim();

  if (name.length < 2 || name.length > 120) {
    throw new Error('Please enter your name (2–120 characters).');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 180) {
    throw new Error('Please enter a valid email address.');
  }
  if (message.length < 10 || message.length > 4000) {
    throw new Error('Please share a brief description of your project (at least 10 characters).');
  }

  const { error } = await supabase.from('contact_messages').insert({
    name,
    email,
    project_type: projectType || 'Custom Video Package',
    message,
    status: 'new',
  });

  if (error) {
    throw new Error('Unable to save your message right now. Please try emailing us directly.');
  }
}

// ---------------------------------------------------------------------------
// Admin authorization & overview
// ---------------------------------------------------------------------------

export async function checkIsCurrentUserAdmin(accessToken?: string): Promise<boolean> {
  if (accessToken) {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/is_admin`, {
      method: 'POST',
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(
        text.includes('is_admin')
          ? 'Database setup incomplete. Please run supabase/schema.sql in Supabase SQL Editor first.'
          : text || `Admin check failed (${res.status}).`,
      );
    }
    const result = await res.json();
    return Boolean(result);
  }

  const { data, error } = await supabase.rpc('is_admin');
  if (error) {
    throw new Error(
      error.message.includes('is_admin')
        ? 'Database setup incomplete. Please run supabase/schema.sql in Supabase SQL Editor first.'
        : error.message,
    );
  }
  return Boolean(data);
}

export async function fetchAdminOverview() {
  const [projectsRes, servicesRes, adSlotsRes, messagesRes, settingsRes] =
    await Promise.all([
      supabase
        .from('projects')
        .select('*')
        .order('display_order', { ascending: true })
        .order('id', { ascending: true }),
      supabase
        .from('services')
        .select('*')
        .order('display_order', { ascending: true })
        .order('id', { ascending: true }),
      supabase
        .from('ad_slots')
        .select('*')
        .order('slot_number', { ascending: true }),
      supabase
        .from('contact_messages')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase.from('site_settings').select('*').eq('key', 'main').maybeSingle(),
    ]);

  const firstError =
    projectsRes.error ||
    servicesRes.error ||
    adSlotsRes.error ||
    messagesRes.error ||
    settingsRes.error;
  if (firstError) {
    throw new Error(firstError.message);
  }

  return {
    projects: (projectsRes.data || []).map((r) =>
      mapProjectRow(r as Record<string, unknown>),
    ),
    services: (servicesRes.data || []).map((r) =>
      mapServiceRow(r as Record<string, unknown>),
    ),
    adSlots: (adSlotsRes.data || [])
      .map((r) => mapAdSlotRow(r as Record<string, unknown>))
      .filter((slot) => slot.slotKey !== 'header-top-banner')
      .map((slot, index) => ({ ...slot, slotNumber: index + 1 })),
    messages: (messagesRes.data || []).map((r) =>
      mapMessageRow(r as Record<string, unknown>),
    ),
    settings: settingsRes.data
      ? mapSettingsRow(settingsRes.data as Record<string, unknown>)
      : { ...DEFAULT_SITE_SETTINGS },
  };
}

// ---------------------------------------------------------------------------
// Admin media upload (Supabase Storage bucket: "media")
// ---------------------------------------------------------------------------

export async function uploadMediaImage(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only JPG, PNG, WebP, or GIF images are allowed.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image must be 5 MB or smaller.');
  }

  const ext = (file.name.split('.').pop() || 'jpg')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 6);
  const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext || 'jpg'}`;

  const { error: uploadError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, file, {
      contentType: file.type,
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(
      uploadError.message.includes('Bucket not found')
        ? 'Storage bucket "media" not found. Create a public bucket named "media" in Supabase Storage.'
        : uploadError.message,
    );
  }

  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  if (!data?.publicUrl) {
    throw new Error('Could not resolve uploaded image URL.');
  }
  return data.publicUrl;
}

// ---------------------------------------------------------------------------
// Admin CRUD mutations
// ---------------------------------------------------------------------------

export interface ProjectPayload {
  title: string;
  category: string;
  clientName: string;
  duration: string;
  summary: string;
  thumbnailUrl: string;
  videoUrl: string;
  visualTheme: string;
  aspectRatio: string;
  isFeatured: boolean;
  displayOrder: number;
}

function assertSafePortfolioVideoUrl(videoUrl: string) {
  const clean = videoUrl.trim();
  if (!clean) return;
  if (isBlockedSocialOrWhatsAppUrl(clean)) {
    throw new Error(
      'Social media and WhatsApp links are disabled for portfolio projects. Use a direct .mp4, .webm, or .ogg video URL.',
    );
  }
  const isDirectVideo =
    (clean.startsWith('/') || /^https?:\/\//i.test(clean)) &&
    /\.(mp4|webm|ogg)(\?.*)?$/i.test(clean);
  if (!isDirectVideo) {
    throw new Error(
      'Please enter a direct .mp4, .webm, or .ogg video URL so previews play inside the site without redirecting.',
    );
  }
}

export async function createProject(payload: ProjectPayload): Promise<ProjectItem> {
  assertSafePortfolioVideoUrl(payload.videoUrl);
  const { data, error } = await supabase
    .from('projects')
    .insert({
      slug: slugify(payload.title),
      title: payload.title.trim(),
      category: payload.category,
      client_name: payload.clientName.trim(),
      duration: payload.duration.trim() || '0:30',
      summary: payload.summary.trim(),
      thumbnail_url: payload.thumbnailUrl.trim(),
      video_url: payload.videoUrl.trim(),
      visual_theme: payload.visualTheme || 'violet-cinema',
      aspect_ratio: payload.aspectRatio || '4:3',
      is_featured: Boolean(payload.isFeatured),
      display_order: Number(payload.displayOrder) || 0,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapProjectRow(data as Record<string, unknown>);
}

export async function updateProject(
  id: number,
  payload: ProjectPayload,
): Promise<ProjectItem> {
  assertSafePortfolioVideoUrl(payload.videoUrl);
  const { data, error } = await supabase
    .from('projects')
    .update({
      title: payload.title.trim(),
      category: payload.category,
      client_name: payload.clientName.trim(),
      duration: payload.duration.trim() || '0:30',
      summary: payload.summary.trim(),
      thumbnail_url: payload.thumbnailUrl.trim(),
      video_url: payload.videoUrl.trim(),
      visual_theme: payload.visualTheme || 'violet-cinema',
      aspect_ratio: payload.aspectRatio || '4:3',
      is_featured: Boolean(payload.isFeatured),
      display_order: Number(payload.displayOrder) || 0,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapProjectRow(data as Record<string, unknown>);
}

export async function deleteProject(id: number): Promise<void> {
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export interface ServicePayload {
  title: string;
  icon: string;
  description: string;
  deliverable: string;
  displayOrder: number;
  isActive: boolean;
}

export async function createService(payload: ServicePayload): Promise<ServiceItem> {
  const { data, error } = await supabase
    .from('services')
    .insert({
      title: payload.title.trim(),
      icon: payload.icon || 'film',
      description: payload.description.trim(),
      deliverable: payload.deliverable.trim(),
      display_order: Number(payload.displayOrder) || 0,
      is_active: Boolean(payload.isActive),
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapServiceRow(data as Record<string, unknown>);
}

export async function updateService(
  id: number,
  payload: ServicePayload,
): Promise<ServiceItem> {
  const { data, error } = await supabase
    .from('services')
    .update({
      title: payload.title.trim(),
      icon: payload.icon || 'film',
      description: payload.description.trim(),
      deliverable: payload.deliverable.trim(),
      display_order: Number(payload.displayOrder) || 0,
      is_active: Boolean(payload.isActive),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapServiceRow(data as Record<string, unknown>);
}

export async function deleteService(id: number): Promise<void> {
  const { error } = await supabase.from('services').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function updateAdSlot(
  id: number,
  payload: {
    name: string;
    placementDescription: string;
    formatLabel: string;
    widthHint: number;
    heightHint: number;
    isEnabled: boolean;
    embedCode: string;
    adLinkUrl: string;
  },
): Promise<AdSlotItem> {
  const cleanLink = payload.adLinkUrl.trim();
  if (cleanLink && !/^https?:\/\//i.test(cleanLink)) {
    throw new Error('Ad link URL must start with https:// or http://');
  }

  const { data, error } = await supabase
    .from('ad_slots')
    .update({
      name: payload.name.trim(),
      placement_description: payload.placementDescription.trim(),
      format_label: payload.formatLabel.trim() || 'Banner 728 × 90',
      width_hint: Number(payload.widthHint) || 728,
      height_hint: Number(payload.heightHint) || 90,
      is_enabled: Boolean(payload.isEnabled),
      embed_code: payload.embedCode,
      ad_link_url: cleanLink,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapAdSlotRow(data as Record<string, unknown>);
}

export async function updateMessageStatus(id: number, status: string): Promise<void> {
  const { error } = await supabase
    .from('contact_messages')
    .update({ status })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteMessage(id: number): Promise<void> {
  const { error } = await supabase.from('contact_messages').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function updateSiteSettings(
  payload: Omit<SiteSettingsItem, 'id' | 'key'>,
): Promise<SiteSettingsItem> {
  const { data, error } = await supabase
    .from('site_settings')
    .upsert(
      {
        key: 'main',
        brand_name: payload.brandName.trim(),
        hero_heading: payload.heroHeading.trim(),
        hero_subtitle: payload.heroSubtitle.trim(),
        about_heading: payload.aboutHeading.trim(),
        about_description: payload.aboutDescription.trim(),
        creator_name: payload.creatorName.trim(),
        creator_role: payload.creatorRole.trim(),
        creator_photo_url: payload.creatorPhotoUrl.trim(),
        contact_heading: payload.contactHeading.trim(),
        contact_email: payload.contactEmail.trim(),
        whatsapp_number: (payload.whatsappNumber || '').trim(),
        whatsapp_message: (payload.whatsappMessage || '').trim(),
        instagram_url: payload.instagramUrl.trim(),
        youtube_url: payload.youtubeUrl.trim(),
        twitter_url: payload.twitterUrl.trim(),
        footer_description: payload.footerDescription.trim(),
        copyright_text: payload.copyrightText.trim(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' },
    )
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapSettingsRow(data as Record<string, unknown>);
}
