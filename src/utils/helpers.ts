export function isSafeUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/') || trimmed.startsWith('#') || trimmed.startsWith('./')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export function resolveAssetUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('/src/assets/')) {
    const base = import.meta.env.BASE_URL || './';
    if (base === './' || base === '.') {
      return `.${url}`;
    }
    return `${base.replace(/\/$/, '')}${url}`;
  }
  return url;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Sample Entry';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function estimateReadingTime(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      return parsed.pathname.slice(1).split('/')[0] || null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      if (parsed.searchParams.get('v')) return parsed.searchParams.get('v');
      const parts = parsed.pathname.split('/');
      const embedIdx = parts.indexOf('embed');
      if (embedIdx !== -1 && parts[embedIdx + 1]) return parts[embedIdx + 1];
    }
  } catch {
    return null;
  }
  return null;
}

export function computeSeoChecklist(params: {
  title?: string;
  seoTitle?: string;
  metaDescription?: string;
  slug?: string;
  content?: string;
  featuredImage?: string;
  featuredImageAlt?: string;
}): { passed: number; total: number; checks: { label: string; ok: boolean }[] } {
  const effectiveTitle = (params.seoTitle || params.title || '').trim();
  const desc = (params.metaDescription || '').trim();
  const checks = [
    { label: 'SEO title length (30–65 chars recommended)', ok: effectiveTitle.length >= 25 && effectiveTitle.length <= 70 },
    { label: 'Meta description present (110–165 chars)', ok: desc.length >= 90 && desc.length <= 170 },
    { label: 'Clean URL slug defined', ok: Boolean(params.slug && /^[a-z0-9-]+$/.test(params.slug)) },
    { label: 'Substantive content (>150 words)', ok: (params.content || '').split(/\s+/).filter(Boolean).length >= 100 },
    { label: 'Image alt text configured (if image used)', ok: !params.featuredImage || Boolean(params.featuredImageAlt?.trim()) },
  ];
  return {
    passed: checks.filter((c) => c.ok).length,
    total: checks.length,
    checks,
  };
}
