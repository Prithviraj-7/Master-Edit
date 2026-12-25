export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  const text = encodeURIComponent(message || 'Hi MASTER EDITS, I want to discuss a video project.');
  if (!digits) return `https://wa.me/?text=${text}`;
  return `https://wa.me/${digits}?text=${text}`;
}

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
  kind: 'iframe' | 'video' | 'none';
  src: string;
}

export function parseVideoEmbed(rawUrl: string | undefined): ParsedVideoEmbed {
  if (!rawUrl) return { kind: 'none', src: '' };
  const trimmed = rawUrl.trim();
  if (!trimmed) return { kind: 'none', src: '' };

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { kind: 'none', src: '' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { kind: 'none', src: '' };
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

  // Direct video files
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
    return { kind: 'video', src: parsed.toString() };
  }

  // YouTube
  if (host === 'youtube.com' || host === 'm.youtube.com') {
    const v = parsed.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
      return { kind: 'iframe', src: `https://www.youtube.com/embed/${v}?autoplay=1&rel=0` };
    }
    const shortsMatch = parsed.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]{6,20})/);
    if (shortsMatch) {
      return { kind: 'iframe', src: `https://www.youtube.com/embed/${shortsMatch[1]}?autoplay=1&rel=0` };
    }
    const embedMatch = parsed.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{6,20})/);
    if (embedMatch) {
      return { kind: 'iframe', src: `https://www.youtube.com/embed/${embedMatch[1]}?autoplay=1&rel=0` };
    }
  }
  if (host === 'youtu.be') {
    const id = parsed.pathname.replace(/^\//, '').split('/')[0];
    if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return { kind: 'iframe', src: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0` };
    }
  }

  // Vimeo
  if (host === 'vimeo.com') {
    const vimeoId = parsed.pathname.replace(/^\//, '').split('/')[0];
    if (vimeoId && /^\d{5,15}$/.test(vimeoId)) {
      return { kind: 'iframe', src: `https://player.vimeo.com/video/${vimeoId}?autoplay=1` };
    }
  }
  if (host === 'player.vimeo.com' && parsed.pathname.startsWith('/video/')) {
    return { kind: 'iframe', src: parsed.toString() };
  }

  return { kind: 'none', src: '' };
}
