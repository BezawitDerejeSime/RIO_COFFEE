/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { LayoutDashboard, Store } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MasterDashboard } from './components/MasterDashboard';
import { TenantMenuView } from './components/TenantMenuView';
import { DEFAULT_CATEGORIES, DEFAULT_MENU_ITEMS, LANGUAGES, UI_TRANSLATIONS } from './data/menuData';
import { DEFAULT_RESTAURANT } from './data/templates';
import { auth } from './lib/firebase';
import {
  fetchRestaurantBySlug,
  fetchRestaurantMenu,
  submitCustomerFeedback,
} from './lib/restaurantService';
import { DEFAULT_FLAGSHIP_SLUG, navigateToRoute, parseRouteFromLocation } from './lib/routing';
import type { AppRoute, LanguageCode, MenuCategory, MenuItem, Restaurant } from './types/menu';

function AppInner() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('rio-coffee-theme');
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  const [language, setLanguage] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem('rio-coffee-lang') as LanguageCode | null;
      if (saved && saved in UI_TRANSLATIONS) return saved;
      return 'en';
    } catch {
      return 'en';
    }
  });

  const [loadingTenant, setLoadingTenant] = useState(false);
  const [tenantStatus, setTenantStatus] = useState<'ready' | 'not_found' | 'draft'>('ready');
  const [restaurant, setRestaurant] = useState<Restaurant>(DEFAULT_RESTAURANT);
  const [categories, setCategories] = useState<MenuCategory[]>(DEFAULT_CATEGORIES);
  const [items, setItems] = useState<MenuItem[]>(DEFAULT_MENU_ITEMS);
  const [isCloudBacked, setIsCloudBacked] = useState(false);
  const [menuRevision, setMenuRevision] = useState(0);

  const currentLangOption = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[3];

  // Sync theme
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('rio-coffee-theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#0D0D0D' : '#F6F4F0');
    }
  }, [isDark]);

  // Sync language direction
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = currentLangOption.dir;
    try {
      localStorage.setItem('rio-coffee-lang', language);
    } catch {
      // Ignore storage errors
    }
  }, [language, currentLangOption.dir]);

  // Subscribe to Firebase Auth readiness
  useEffect(() => {
    return onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
  }, []);

  // Listen to browser navigation (URL slugs)
  useEffect(() => {
    const onPopState = () => setRoute(parseRouteFromLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Fetch active tenant menu from Firestore whenever slug route changes
  useEffect(() => {
    if (route.view !== 'menu') return;
    let cancelled = false;
    const slug = route.slug;

    async function loadTenant() {
      setLoadingTenant(true);
      setTenantStatus('ready');

      try {
        const doc = await fetchRestaurantBySlug(slug);
        if (cancelled) return;

        if (doc) {
          const menu = await fetchRestaurantMenu(slug);
          if (cancelled) return;
          setRestaurant(doc);
          setCategories(menu.categories);
          setItems(menu.items);
          setIsCloudBacked(true);
          setTenantStatus('ready');
          document.title = `${doc.name} — Digital Menu`;
          return;
        }

        // Default flagship / or /rio-coffee always works even before syncing to cloud
        if (slug === DEFAULT_FLAGSHIP_SLUG) {
          setRestaurant(DEFAULT_RESTAURANT);
          setCategories(DEFAULT_CATEGORIES);
          setItems(DEFAULT_MENU_ITEMS);
          setIsCloudBacked(false);
          setTenantStatus('ready');
          document.title = 'RIO COFFEE — Coffee from the Origin | Digital Menu';
          return;
        }

        setTenantStatus('not_found');
        setIsCloudBacked(false);
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message.toLowerCase() : '';
        if (slug === DEFAULT_FLAGSHIP_SLUG && !msg.includes('quota')) {
          setRestaurant(DEFAULT_RESTAURANT);
          setCategories(DEFAULT_CATEGORIES);
          setItems(DEFAULT_MENU_ITEMS);
          setIsCloudBacked(false);
          setTenantStatus('ready');
        } else if (msg.includes('permission')) {
          setTenantStatus('draft');
        } else {
          setTenantStatus('not_found');
        }
      } finally {
        if (!cancelled) {
          setLoadingTenant(false);
        }
      }
    }

    void loadTenant();

    return () => {
      cancelled = true;
    };
  }, [route, menuRevision]);

  const handleOpenDashboard = useCallback(
    (slug?: string) => {
      navigateToRoute({ view: 'admin', slug: slug ?? (route.view === 'menu' ? route.slug : null) });
    },
    [route]
  );

  const handleBackToMenu = useCallback((slug: string) => {
    navigateToRoute({
      view: 'menu',
      slug,
      isRootDefault: false,
    });
  }, []);

  const handleRestaurantMutated = useCallback(() => {
    setMenuRevision((r) => r + 1);
  }, []);

  const handleSubmitFeedback = useCallback(
    async (rating: number, comment: string) => {
      if (isCloudBacked && route.view === 'menu') {
        await submitCustomerFeedback(route.slug, rating, comment);
      }
    },
    [isCloudBacked, route]
  );

  if (route.view === 'admin') {
    document.title = 'Master Dashboard — Multi-Tenant QR Menus';
    return (
      <MasterDashboard
        user={user}
        authReady={authReady}
        initialSlug={route.slug}
        isDark={isDark}
        onToggleTheme={() => setIsDark((p) => !p)}
        onBackToMenu={handleBackToMenu}
        onRestaurantMutated={handleRestaurantMutated}
      />
    );
  }

  if (loadingTenant) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F4F0] text-[#141414] dark:bg-[#0D0D0D] dark:text-white">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-[#D49A2A]/30 border-t-[#D49A2A]" />
          <p className="mt-3 text-sm font-medium text-[#6B6760] dark:text-[#9CA3AF]">
            Loading menu...
          </p>
        </div>
      </div>
    );
  }

  if (tenantStatus === 'not_found' || tenantStatus === 'draft') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F4F0] p-6 text-[#141414] dark:bg-[#0D0D0D] dark:text-white">
        <div className="w-full max-w-md rounded-3xl border border-[#DFDBD3] bg-white p-8 text-center shadow-xl dark:border-[#2A2A2A] dark:bg-[#161616]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D49A2A]/16 text-[#B87D14] dark:text-[#E0A82E]">
            <Store className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="font-display mt-4 text-xl font-extrabold">
            {tenantStatus === 'draft' ? 'Menu coming soon' : 'Restaurant not found'}
          </h1>
          <p className="mt-2 text-sm text-[#6B6760] dark:text-[#9CA3AF]">
            {tenantStatus === 'draft'
              ? `/${route.slug} is currently saved as a draft. Publish it from your Master Dashboard to make it visible to guests.`
              : `No menu exists yet at /${route.slug}. You can create it in seconds from the Master Dashboard.`}
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => handleOpenDashboard(route.slug)}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#D49A2A] px-5 font-display text-sm font-bold text-[#0D0D0D] hover:bg-[#E0A82E]"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              <span>Open Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => handleBackToMenu(DEFAULT_FLAGSHIP_SLUG)}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-[#DFDBD3] px-5 text-sm font-semibold text-[#4B4740] dark:border-[#2E2E2E] dark:text-[#CFCBC4]"
            >
              View RIO COFFEE
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <TenantMenuView
      restaurant={restaurant}
      categories={categories}
      items={items}
      isDark={isDark}
      onToggleTheme={() => setIsDark((p) => !p)}
      language={language}
      onChangeLanguage={setLanguage}
      onOpenDashboard={() => handleOpenDashboard(restaurant.slug)}
      onSubmitFeedback={handleSubmitFeedback}
      isCloudBacked={isCloudBacked}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
    </ErrorBoundary>
  );
}
