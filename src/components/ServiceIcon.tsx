import {
  Clapperboard,
  Film,
  Instagram,
  Layers,
  Megaphone,
  Share2,
  ShoppingBag,
  Sparkles,
  Zap,
} from 'lucide-react';

export function ServiceIcon({ name, className = 'h-5 w-5' }: { name: string; className?: string }) {
  switch (name.toLowerCase()) {
    case 'instagram':
      return <Instagram className={className} aria-hidden="true" />;
    case 'zap':
      return <Zap className={className} aria-hidden="true" />;
    case 'megaphone':
      return <Megaphone className={className} aria-hidden="true" />;
    case 'shopping-bag':
      return <ShoppingBag className={className} aria-hidden="true" />;
    case 'clapperboard':
      return <Clapperboard className={className} aria-hidden="true" />;
    case 'layers':
      return <Layers className={className} aria-hidden="true" />;
    case 'share-2':
      return <Share2 className={className} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
    default:
      return <Film className={className} aria-hidden="true" />;
  }
}

export const SERVICE_ICON_OPTIONS = [
  { value: 'instagram', label: 'Instagram / Reels' },
  { value: 'zap', label: 'Lightning / Shorts' },
  { value: 'megaphone', label: 'Megaphone / UGC Ads' },
  { value: 'shopping-bag', label: 'Product Ads' },
  { value: 'clapperboard', label: 'Cinematic Film' },
  { value: 'layers', label: 'Motion Graphics' },
  { value: 'share-2', label: 'Social Media' },
  { value: 'sparkles', label: 'Promotional' },
  { value: 'film', label: 'General Film' },
];
