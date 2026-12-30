import type { AppRoute } from '../types/menu';
import { normalizeSlug, RESERVED_SLUGS } from './validation';

export const DEFAULT_FLAGSHIP_SLUG = 'rio-coffee';

export function parseRouteFromLocation(loc: Location = window.location): AppRoute {
  const pathname = loc.pathname.replace(/\/+$/, '') || '/';
  const segments = pathname.split('/').filter(Boolean);

  // /admin or /admin/:slug
  if (segments[0] === 'admin' || segments[0] === 'dashboard') {
    const slug = segments[1] ? normalizeSlug(decodeURIComponent(segments[1])) : null;
    return { view: 'admin', slug: slug || null };
  }

  // /:slug
  if (segments.length >= 1) {
    const candidate = normalizeSlug(decodeURIComponent(segments[0]));
    if (candidate && !RESERVED_SLUGS.has(candidate)) {
      return { view: 'menu', slug: candidate, isRootDefault: false };
    }
  }

  // Query param fallback (?menu=slug or ?admin=1)
  const params = new URLSearchParams(loc.search);
  const queryAdmin = params.get('admin');
  if (queryAdmin !== null) {
    const queryMenu = params.get('menu');
    return { view: 'admin', slug: queryMenu ? normalizeSlug(queryMenu) : null };
  }
  const queryMenu = params.get('menu');
  if (queryMenu) {
    const candidate = normalizeSlug(queryMenu);
    if (candidate && !RESERVED_SLUGS.has(candidate)) {
      return { view: 'menu', slug: candidate, isRootDefault: false };
    }
  }

  // Hash fallback (#/admin or #/:slug)
  const hash = loc.hash.replace(/^#\/?/, '').trim();
  if (hash) {
    const hashSegs = hash.split('/').filter(Boolean);
    if (hashSegs[0] === 'admin') {
      const slug = hashSegs[1] ? normalizeSlug(decodeURIComponent(hashSegs[1])) : null;
      return { view: 'admin', slug: slug || null };
    }
    const candidate = normalizeSlug(decodeURIComponent(hashSegs[0]));
    if (candidate && !RESERVED_SLUGS.has(candidate)) {
      return { view: 'menu', slug: candidate, isRootDefault: false };
    }
  }

  return { view: 'menu', slug: DEFAULT_FLAGSHIP_SLUG, isRootDefault: true };
}

export function routeToPath(route: AppRoute): string {
  if (route.view === 'admin') {
    return route.slug ? `/admin/${route.slug}` : '/admin';
  }
  if (route.isRootDefault || route.slug === DEFAULT_FLAGSHIP_SLUG) return '/';
  return `/?menu=${encodeURIComponent(route.slug)}`;
}

export function navigateToRoute(route: AppRoute, replace = false): void {
  const path = routeToPath(route);
  const current = `${window.location.pathname}${window.location.search}`;
  if (current === path && !window.location.hash) {
    return;
  }
  if (replace) {
    window.history.replaceState(null, '', path);
  } else {
    window.history.pushState(null, '', path);
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export const QR_BASE_URL_STORAGE_KEY = 'rio-qr-base-url';

export function isPreviewOrLocalOrigin(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.includes('ais-dev-') ||
    lower.includes('ais-pre-') ||
    lower.includes('localhost') ||
    lower.includes('127.0.0.1')
  );
}

export function getSavedCustomBaseUrl(): string | null {
  try {
    const saved = localStorage.getItem(QR_BASE_URL_STORAGE_KEY)?.trim();
    if (!saved) return null;
    const parsed = new URL(saved);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export function saveCustomBaseUrl(value: string): void {
  try {
    const trimmed = value.trim();
    if (!trimmed) {
      localStorage.removeItem(QR_BASE_URL_STORAGE_KEY);
      return;
    }
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      localStorage.setItem(QR_BASE_URL_STORAGE_KEY, parsed.origin);
    }
  } catch {
    // Ignore invalid URL while user is typing
  }
}

export function getDefaultQrBaseUrl(fallbackOrigin = ''): string {
  if (typeof window !== 'undefined' && window.location.origin) {
    if (!isPreviewOrLocalOrigin(window.location.origin)) {
      return window.location.origin;
    }
  }
  const saved = getSavedCustomBaseUrl();
  if (saved) return saved;
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }
  return fallbackOrigin;
}

export function buildTenantMenuUrl(baseUrl: string, slug: string): string {
  const cleanSlug = normalizeSlug(slug) || DEFAULT_FLAGSHIP_SLUG;
  const trimmed = baseUrl.trim();
  try {
    const parsed = new URL(trimmed);
    const origin = parsed.origin;
    if (cleanSlug === DEFAULT_FLAGSHIP_SLUG) {
      return `${origin}/`;
    }
    return `${origin}/?menu=${encodeURIComponent(cleanSlug)}`;
  } catch {
    const cleanBase = trimmed.replace(/\/+$/, '');
    if (cleanSlug === DEFAULT_FLAGSHIP_SLUG) {
      return `${cleanBase}/`;
    }
    return `${cleanBase}/?menu=${encodeURIComponent(cleanSlug)}`;
  }
}
