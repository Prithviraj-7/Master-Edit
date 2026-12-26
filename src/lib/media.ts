export function sanitizeExternalHref(raw: string | undefined): string {
  if (!raw) return '#';
  const trimmed = raw.trim();
  if (!trimmed) return '#';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '#';
  }
  return '#';
}

export interface ParsedVideoEmbed {
  kind: 'video' | 'none';
  src: string;
}

// Allow only direct self-hosted or CDN video files so portfolio clicks
// play inside the modal and never redirect to social media or WhatsApp.
export function parseVideoEmbed(rawUrl: string | undefined): ParsedVideoEmbed {
  if (!rawUrl) return { kind: 'none', src: '' };
  const trimmed = rawUrl.trim();
  if (!trimmed) return { kind: 'none', src: '' };

  if (trimmed.startsWith('/') && /\.(mp4|webm|ogg)(\?.*)?$/i.test(trimmed)) {
    return { kind: 'video', src: trimmed };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { kind: 'none', src: '' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { kind: 'none', src: '' };
  }

  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
    return { kind: 'video', src: parsed.toString() };
  }

  return { kind: 'none', src: '' };
}

const BLOCKED_PORTFOLIO_HOSTS = [
  'wa.me',
  'whatsapp.com',
  'api.whatsapp.com',
  'instagram.com',
  'facebook.com',
  'fb.com',
  'fb.watch',
  'tiktok.com',
  'twitter.com',
  'x.com',
  'youtube.com',
  'm.youtube.com',
  'youtu.be',
  't.me',
  'telegram.me',
];

export function isBlockedSocialOrWhatsAppUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    return BLOCKED_PORTFOLIO_HOSTS.some(
      (blocked) => host === blocked || host.endsWith(`.${blocked}`),
    );
  } catch {
    return false;
  }
}
