import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').default(''),
  role: text('role').notNull().default('viewer'), // 'admin' | 'viewer'
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  category: text('category').notNull(), // Reels | UGC Ads | Product Ads | Cinematic Edits | Motion Graphics
  clientName: text('client_name').notNull().default(''),
  duration: text('duration').notNull().default('0:30'),
  summary: text('summary').notNull().default(''),
  thumbnailUrl: text('thumbnail_url').notNull().default(''),
  videoUrl: text('video_url').notNull().default(''),
  visualTheme: text('visual_theme').notNull().default('violet-cinema'),
  aspectRatio: text('aspect_ratio').notNull().default('4:3'),
  isFeatured: boolean('is_featured').notNull().default(false),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  icon: text('icon').notNull().default('film'),
  description: text('description').notNull(),
  deliverable: text('deliverable').notNull().default(''),
  displayOrder: integer('display_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  projectType: text('project_type').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('new'), // new | read | replied | archived
  ipHash: text('ip_hash').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const adSlots = pgTable('ad_slots', {
  id: serial('id').primaryKey(),
  slotKey: text('slot_key').notNull().unique(),
  slotNumber: integer('slot_number').notNull(),
  name: text('name').notNull(),
  placementDescription: text('placement_description').notNull(),
  formatLabel: text('format_label').notNull().default('Responsive Banner'),
  widthHint: integer('width_hint').notNull().default(728),
  heightHint: integer('height_hint').notNull().default(90),
  isEnabled: boolean('is_enabled').notNull().default(true),
  embedCode: text('embed_code').notNull().default(''),
  adLinkUrl: text('ad_link_url').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique().default('main'),
  brandName: text('brand_name').notNull().default('MASTER EDITS'),
  heroHeading: text('hero_heading').notNull().default('WE CREATE VIDEOS THAT CAPTURE ATTENTION.'),
  heroSubtitle: text('hero_subtitle')
    .notNull()
    .default('Professional Video Editing | Reels | Shorts | UGC Ads | Cinematic Edits'),
  aboutHeading: text('about_heading').notNull().default('THE CREATOR BEHIND MASTER EDITS'),
  aboutDescription: text('about_description')
    .notNull()
    .default(
      'I transform ordinary footage into engaging visual experiences. From short-form content to promotional advertisements, my goal is to make every edit visually powerful and memorable.',
    ),
  creatorName: text('creator_name').notNull().default('Aarav Sinha'),
  creatorRole: text('creator_role').notNull().default('Lead Video Editor & Creative Director'),
  creatorPhotoUrl: text('creator_photo_url').notNull().default('/src/assets/images/creator_portrait_1798206114409.jpg'),
  contactHeading: text('contact_heading').notNull().default("LET'S CREATE SOMETHING AMAZING"),
  contactEmail: text('contact_email').notNull().default('hello@masteredits.studio'),
  whatsappNumber: text('whatsapp_number').notNull().default('919876543210'),
  whatsappMessage: text('whatsapp_message')
    .notNull()
    .default('Hi Master Edits! I would like to discuss a video editing project.'),
  instagramUrl: text('instagram_url').notNull().default('https://instagram.com/masteredits.studio'),
  youtubeUrl: text('youtube_url').notNull().default('https://youtube.com/@mastereditsstudio'),
  twitterUrl: text('twitter_url').notNull().default('https://x.com/mastereditsstudio'),
  footerDescription: text('footer_description')
    .notNull()
    .default(
      'A creative video editing studio crafting high-retention Reels, performance UGC ads, product commercials, and cinematic brand films.',
    ),
  copyrightText: text('copyright_text')
    .notNull()
    .default('© 2026 MASTER EDITS. All rights reserved.'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const mediaAssets = pgTable('media_assets', {
  id: text('id').primaryKey(),
  mimeType: text('mime_type').notNull(),
  dataBase64: text('data_base64').notNull(),
  originalName: text('original_name').notNull().default('upload'),
  sizeBytes: integer('size_bytes').notNull().default(0),
  uploadedByUid: text('uploaded_by_uid').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
