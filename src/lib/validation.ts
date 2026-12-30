/**
 * Shared validation constants synced verbatim with firebase-blueprint.json and firestore.rules.
 */
export const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{1,62}$/;
export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export const LIMITS = {
  slugMin: 2,
  slugMax: 63,
  idMax: 80,
  uidMax: 128,
  restaurantNameMax: 80,
  taglineMax: 120,
  locationMax: 120,
  phoneMax: 40,
  hoursMax: 80,
  urlMax: 500,
  categoryLabelMax: 60,
  itemTitleMax: 100,
  imgClassNameMax: 120,
  shortDescMax: 160,
  fullDescMax: 600,
  feedbackCommentMax: 500,
  maxPrice: 1_000_000,
  maxPrepMinutes: 300,
} as const;

export const ALLOWED_TRANSLATION_KEYS = ['am', 'om', 'ti', 'ar', 'zh'] as const;

export const RESERVED_SLUGS = new Set([
  'admin',
  'dashboard',
  'api',
  'assets',
  'src',
  'public',
  'login',
  'signup',
  'settings',
]);

export function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, LIMITS.slugMax);
}

export function isValidSlug(slug: string): boolean {
  return (
    slug.length >= LIMITS.slugMin &&
    slug.length <= LIMITS.slugMax &&
    SLUG_REGEX.test(slug) &&
    !RESERVED_SLUGS.has(slug)
  );
}

export function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, LIMITS.idMax - 6);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${cleaned || fallbackPrefix}-${suffix}`;
}

export function clampStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function isValidHttpOrLocalUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > LIMITS.urlMax) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidHexColor(color: string): boolean {
  return HEX_COLOR_REGEX.test(color.trim());
}
