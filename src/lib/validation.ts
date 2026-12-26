import { z } from 'zod';

export function isSafeMediaOrWebUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/api/media/') || trimmed.startsWith('/src/assets/images/')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const safeUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(isSafeMediaOrWebUrl, {
    message: 'Only valid http(s) URLs or studio media paths are permitted.',
  });

export const contactSubmissionSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(180),
  projectType: z.string().trim().min(2, 'Please select a project type.').max(100),
  message: z.string().trim().min(10, 'Please share at least a short project brief.').max(3000),
  // Anti-spam fields
  website: z.string().max(200).optional().default(''),
  formLoadedAt: z.number().optional(),
});

export const projectInputSchema = z.object({
  title: z.string().trim().min(2).max(120),
  category: z.enum(['Reels', 'UGC Ads', 'Product Ads', 'Cinematic Edits', 'Motion Graphics']),
  clientName: z.string().trim().max(120).optional().default(''),
  duration: z.string().trim().max(20).optional().default('0:30'),
  summary: z.string().trim().max(1000).optional().default(''),
  thumbnailUrl: safeUrlSchema.optional().default(''),
  videoUrl: safeUrlSchema.optional().default(''),
  visualTheme: z.string().trim().max(60).optional().default('violet-cinema'),
  aspectRatio: z.enum(['4:3', '16:9', '9:16']).optional().default('4:3'),
  isFeatured: z.boolean().optional().default(false),
  displayOrder: z.number().int().min(0).max(999).optional().default(0),
});

export const serviceInputSchema = z.object({
  title: z.string().trim().min(2).max(120),
  icon: z.string().trim().min(1).max(40).optional().default('film'),
  description: z.string().trim().min(5).max(500),
  deliverable: z.string().trim().max(120).optional().default(''),
  displayOrder: z.number().int().min(0).max(999).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const adSlotUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  placementDescription: z.string().trim().min(2).max(300).optional(),
  formatLabel: z.string().trim().min(2).max(80).optional(),
  widthHint: z.number().int().min(120).max(1600).optional(),
  heightHint: z.number().int().min(50).max(900).optional(),
  isEnabled: z.boolean().optional(),
  embedCode: z.string().max(15000).optional(),
  adLinkUrl: safeUrlSchema.optional(),
});

export const siteSettingsUpdateSchema = z.object({
  brandName: z.string().trim().min(2).max(60).optional(),
  heroHeading: z.string().trim().min(4).max(160).optional(),
  heroSubtitle: z.string().trim().min(4).max(220).optional(),
  aboutHeading: z.string().trim().min(4).max(140).optional(),
  aboutDescription: z.string().trim().min(10).max(1200).optional(),
  creatorName: z.string().trim().min(2).max(100).optional(),
  creatorRole: z.string().trim().min(2).max(120).optional(),
  creatorPhotoUrl: safeUrlSchema.optional(),
  contactHeading: z.string().trim().min(4).max(140).optional(),
  contactEmail: z.string().trim().email().max(180).optional(),
  whatsappNumber: z
    .string()
    .trim()
    .regex(/^[0-9+\s()-]{7,20}$/, 'Enter a valid WhatsApp phone number.')
    .optional(),
  whatsappMessage: z.string().trim().max(300).optional(),
  instagramUrl: safeUrlSchema.optional(),
  youtubeUrl: safeUrlSchema.optional(),
  twitterUrl: safeUrlSchema.optional(),
  footerDescription: z.string().trim().max(400).optional(),
  copyrightText: z.string().trim().max(160).optional(),
});

export const messageStatusUpdateSchema = z.object({
  status: z.enum(['new', 'read', 'replied', 'archived']),
});
