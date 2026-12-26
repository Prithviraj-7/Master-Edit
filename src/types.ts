export const PORTFOLIO_CATEGORIES = [
  'All Projects',
  'Reels',
  'UGC Ads',
  'Product Ads',
  'Cinematic Edits',
  'Motion Graphics',
] as const;

export type PortfolioCategory = Exclude<(typeof PORTFOLIO_CATEGORIES)[number], 'All Projects'>;

export interface ProjectItem {
  id: number;
  slug: string;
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
  createdAt?: string;
  updatedAt?: string;
}

export interface ServiceItem {
  id: number;
  title: string;
  icon: string;
  description: string;
  deliverable: string;
  displayOrder: number;
  isActive: boolean;
}

export interface AdSlotItem {
  id: number;
  slotKey: string;
  slotNumber: number;
  name: string;
  placementDescription: string;
  formatLabel: string;
  widthHint: number;
  heightHint: number;
  isEnabled: boolean;
  embedCode: string;
  adLinkUrl: string;
  updatedAt?: string;
}

export interface ContactMessageItem {
  id: number;
  name: string;
  email: string;
  projectType: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface SiteSettingsItem {
  id?: number;
  key: string;
  brandName: string;
  heroHeading: string;
  heroSubtitle: string;
  aboutHeading: string;
  aboutDescription: string;
  creatorName: string;
  creatorRole: string;
  creatorPhotoUrl: string;
  contactHeading: string;
  contactEmail: string;
  whatsappNumber: string;
  whatsappMessage: string;
  instagramUrl: string;
  youtubeUrl: string;
  twitterUrl: string;
  footerDescription: string;
  copyrightText: string;
}

export interface PublicBootstrapResponse {
  settings: SiteSettingsItem;
  services: ServiceItem[];
  projects: ProjectItem[];
  adSlots: AdSlotItem[];
}

export interface AdminProfileResponse {
  user: {
    id: number;
    uid: string;
    email: string;
    displayName: string | null;
    role: string;
  };
}
