import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  Flame,
  FolderPlus,
  Leaf,
  LogOut,
  Moon,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Star,
  Store,
  Sun,
  Trash2,
} from 'lucide-react';
import { PHOTO_PRESETS, SHARED_APP_URL } from '../data/menuData';
import { ACCENT_PRESETS, HERO_PRESETS } from '../data/templates';
import { isUserAdminEmail, signInWithGoogle, signOutUser } from '../lib/firebase';
import {
  createOrUpdateCategory,
  createRestaurant,
  deleteCategoryAndReassign,
  deleteMenuItemInCloud,
  deleteRestaurant,
  deleteRestaurantFeedback,
  fetchOwnerRestaurants,
  fetchRestaurantFeedback,
  fetchRestaurantMenu,
  reorderCategoriesInCloud,
  resyncRioCoffeeDefaults,
  saveMenuItemToCloud,
  seedRioCoffeeToCloud,
  updateMenuItemPriceInCloud,
  updateRestaurantSettings,
} from '../lib/restaurantService';
import {
  buildTenantMenuUrl,
  DEFAULT_FLAGSHIP_SLUG,
  getDefaultQrBaseUrl,
  navigateToRoute,
} from '../lib/routing';
import { isValidHexColor, isValidHttpOrLocalUrl, LIMITS, sanitizeId } from '../lib/validation';
import type {
  FeedbackEntry,
  MenuCategory,
  MenuItem,
  Restaurant,
  TenantTemplateId,
} from '../types/menu';
import { CreateRestaurantModal } from './CreateRestaurantModal';
import { MenuVisual } from './MenuVisual';
import { QrCodeCard } from './QrCodeCard';
import { SteamOverlay } from './SteamOverlay';

interface MasterDashboardProps {
  user: User | null;
  authReady: boolean;
  initialSlug: string | null;
  isDark: boolean;
  onToggleTheme: () => void;
  onBackToMenu: (slug: string) => void;
  onRestaurantMutated: (slug: string) => void;
}

type DashboardTab = 'items' | 'categories' | 'branding' | 'qr_feedback';

interface ItemFormState {
  id: string | null;
  title: string;
  category: string;
  price: string;
  prepMinutes: string;
  shortDesc: string;
  fullDesc: string;
  isHotDrink: boolean;
  isFasting: boolean;
  imageUrl: string;
}

export function MasterDashboard({
  user,
  authReady,
  initialSlug,
  isDark,
  onToggleTheme,
  onBackToMenu,
  onRestaurantMutated,
}: MasterDashboardProps) {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(initialSlug);
  const [activeTab, setActiveTab] = useState<DashboardTab>('items');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [feedback, setFeedback] = useState<FeedbackEntry[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(false);

  // Item management state
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [savedPriceId, setSavedPriceId] = useState<string | null>(null);
  const [confirmDeleteItemId, setConfirmDeleteItemId] = useState<string | null>(null);
  const [itemForm, setItemForm] = useState<ItemFormState | null>(null);

  // Category state
  const [newCategoryName, setNewCategoryName] = useState('');
  const [catDrafts, setCatDrafts] = useState<Record<string, string>>({});
  const [savedCatId, setSavedCatId] = useState<string | null>(null);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);

  // Branding state
  const [brandDraft, setBrandDraft] = useState<Restaurant | null>(null);
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [deleteConfirmSlug, setDeleteConfirmSlug] = useState('');

  const isAdmin = isUserAdminEmail(user);
  const activeRestaurant = useMemo(
    () => restaurants.find((r) => r.slug === selectedSlug) ?? null,
    [restaurants, selectedSlug]
  );
  const hasRioCoffee = useMemo(
    () => restaurants.some((r) => r.slug === DEFAULT_FLAGSHIP_SLUG),
    [restaurants]
  );

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((curr) => (curr === msg ? null : curr)), 2600);
  };

  // Load owner's restaurants after Google Sign-In
  const refreshRestaurants = async (preferredSlug?: string | null) => {
    if (!user) return;
    setLoadingList(true);
    setActionError(null);
    try {
      const list = await fetchOwnerRestaurants(user.uid, isAdmin);
      setRestaurants(list);
      const target =
        (preferredSlug && list.some((r) => r.slug === preferredSlug) && preferredSlug) ||
        (selectedSlug && list.some((r) => r.slug === selectedSlug) && selectedSlug) ||
        list[0]?.slug ||
        null;
      setSelectedSlug(target);
      if (target) {
        navigateToRoute({ view: 'admin', slug: target }, true);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not load your restaurants.');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    if (!authReady || !user) {
      setRestaurants([]);
      return;
    }
    void refreshRestaurants(initialSlug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  // Load menu + feedback when selected restaurant changes
  const refreshActiveMenu = async (slug: string) => {
    setLoadingMenu(true);
    setActionError(null);
    try {
      const [menu, fb] = await Promise.all([
        fetchRestaurantMenu(slug),
        fetchRestaurantFeedback(slug),
      ]);
      setCategories(menu.categories);
      setItems(menu.items);
      setFeedback(fb);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to load restaurant menu.');
    } finally {
      setLoadingMenu(false);
    }
  };

  useEffect(() => {
    if (!user || !selectedSlug) {
      setCategories([]);
      setItems([]);
      setFeedback([]);
      setBrandDraft(null);
      return;
    }
    const found = restaurants.find((r) => r.slug === selectedSlug) ?? null;
    setBrandDraft(found ? { ...found } : null);
    setItemForm(null);
    setPriceDrafts({});
    setCatDrafts({});
    setCatFilter('all');
    setSearch('');
    setDeleteConfirmSlug('');
    void refreshActiveMenu(selectedSlug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, selectedSlug]);

  useEffect(() => {
    if (activeRestaurant) {
      setBrandDraft({ ...activeRestaurant });
    }
  }, [activeRestaurant]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, MenuCategory>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (!q) return true;
      const catLabel = categoryMap.get(item.category)?.label ?? '';
      return `${item.title} ${item.shortDesc} ${catLabel}`.toLowerCase().includes(q);
    });
  }, [items, search, catFilter, categoryMap]);

  const averageRating = useMemo(() => {
    if (feedback.length === 0) return null;
    const sum = feedback.reduce((acc, f) => acc + f.rating, 0);
    return (sum / feedback.length).toFixed(1);
  }, [feedback]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in was cancelled or blocked.');
    }
  };

  const handleSelectSlug = (slug: string) => {
    setSelectedSlug(slug);
    navigateToRoute({ view: 'admin', slug });
  };

  const handleCreateRestaurant = async (
    data: Omit<Restaurant, 'ownerId' | 'createdAt' | 'updatedAt'>,
    templateId: TenantTemplateId
  ) => {
    if (!user) return;
    const created = await createRestaurant(data, user.uid, templateId);
    setRestaurants((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
    setSelectedSlug(created.slug);
    navigateToRoute({ view: 'admin', slug: created.slug });
    onRestaurantMutated(created.slug);
    flashNotice(`Created "/${created.slug}"!`);
  };

  const handleSeedRio = async () => {
    if (!user) return;
    setBusyAction(true);
    setActionError(null);
    try {
      const created = await seedRioCoffeeToCloud(user.uid);
      setRestaurants((prev) =>
        [...prev.filter((r) => r.slug !== created.slug), created].sort((a, b) =>
          a.name.localeCompare(b.name)
        )
      );
      setSelectedSlug(created.slug);
      navigateToRoute({ view: 'admin', slug: created.slug });
      onRestaurantMutated(created.slug);
      flashNotice('RIO COFFEE (6 categories, 115 items) synced to cloud!');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not sync RIO COFFEE.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleResyncRio = async () => {
    if (!user || !activeRestaurant || activeRestaurant.slug !== DEFAULT_FLAGSHIP_SLUG) return;
    setBusyAction(true);
    setActionError(null);
    try {
      await resyncRioCoffeeDefaults(user.uid);
      await refreshActiveMenu(activeRestaurant.slug);
      onRestaurantMutated(activeRestaurant.slug);
      flashNotice('Restored default RIO COFFEE items.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Restore failed.');
    } finally {
      setBusyAction(false);
    }
  };

  // Item CRUD handlers
  const openAddItem = () => {
    const defaultCat =
      catFilter !== 'all' && categoryMap.has(catFilter)
        ? catFilter
        : categories[0]?.id ?? 'general';
    setItemForm({
      id: null,
      title: '',
      category: defaultCat,
      price: '',
      prepMinutes: '5',
      shortDesc: '',
      fullDesc: '',
      isHotDrink: defaultCat === 'coffee_tea',
      isFasting: false,
      imageUrl: PHOTO_PRESETS[0]?.url ?? '',
    });
  };

  const openEditItem = (item: MenuItem) => {
    setItemForm({
      id: item.id,
      title: item.title,
      category: item.category,
      price: String(item.price),
      prepMinutes: String(item.prepMinutes),
      shortDesc: item.shortDesc,
      fullDesc: item.fullDesc,
      isHotDrink: item.isHotDrink,
      isFasting: Boolean(item.isFasting),
      imageUrl: item.imageUrl,
    });
  };

  const handleSaveInlinePrice = async (item: MenuItem) => {
    if (!activeRestaurant) return;
    const raw = priceDrafts[item.id];
    if (raw === undefined) return;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > LIMITS.maxPrice) return;
    const rounded = Math.round(parsed * 100) / 100;

    try {
      await updateMenuItemPriceInCloud(activeRestaurant.slug, item.id, rounded);
      setItems((prev) =>
        prev.map((entry) => (entry.id === item.id ? { ...entry, price: rounded } : entry))
      );
      setPriceDrafts((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      setSavedPriceId(item.id);
      setTimeout(() => setSavedPriceId((c) => (c === item.id ? null : c)), 1500);
      onRestaurantMutated(activeRestaurant.slug);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update price.');
    }
  };

  const handleSubmitItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeRestaurant || !itemForm) return;
    const title = itemForm.title.trim();
    const price = Number(itemForm.price);
    const prep = Number(itemForm.prepMinutes);
    if (!title) {
      setActionError('Enter an item name.');
      return;
    }
    if (!Number.isFinite(price) || price < 0 || price > LIMITS.maxPrice) {
      setActionError('Enter a valid price in ETB.');
      return;
    }
    if (!isValidHttpOrLocalUrl(itemForm.imageUrl)) {
      setActionError('Use a valid https:// image URL or choose one of the studio photos below.');
      return;
    }

    const isNew = !itemForm.id;
    const id = itemForm.id ?? sanitizeId(title, 'item');
    const existingItem = items.find((i) => i.id === id);
    const nextItem: MenuItem = {
      id,
      category: itemForm.category,
      title: title.slice(0, LIMITS.itemTitleMax),
      price: Math.round(price * 100) / 100,
      prepMinutes: Number.isFinite(prep) && prep > 0 ? Math.min(LIMITS.maxPrepMinutes, Math.round(prep)) : 5,
      isHotDrink: itemForm.isHotDrink,
      isFasting: itemForm.isFasting,
      imageUrl: itemForm.imageUrl.trim() || PHOTO_PRESETS[0]?.url || '',
      imgClassName: existingItem?.imageUrl === itemForm.imageUrl.trim() ? existingItem.imgClassName : undefined,
      shortDesc: (itemForm.shortDesc.trim() || `${title} prepared fresh`).slice(0, LIMITS.shortDescMax),
      fullDesc: (itemForm.fullDesc.trim() || itemForm.shortDesc.trim() || `${title} prepared fresh to order.`).slice(
        0,
        LIMITS.fullDescMax
      ),
      sortOrder: existingItem?.sortOrder ?? items.length,
    };

    setBusyAction(true);
    setActionError(null);
    try {
      await saveMenuItemToCloud(activeRestaurant.slug, nextItem, user.uid, isNew);
      setItems((prev) =>
        isNew ? [...prev, nextItem] : prev.map((entry) => (entry.id === nextItem.id ? nextItem : entry))
      );
      setItemForm(null);
      onRestaurantMutated(activeRestaurant.slug);
      flashNotice(isNew ? `Added "${nextItem.title}"` : `Updated "${nextItem.title}"`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save item.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!activeRestaurant) return;
    try {
      await deleteMenuItemInCloud(activeRestaurant.slug, itemId);
      setItems((prev) => prev.filter((i) => i.id !== itemId));
      setConfirmDeleteItemId(null);
      onRestaurantMutated(activeRestaurant.slug);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete item.');
    }
  };

  // Category CRUD handlers
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeRestaurant) return;
    const label = newCategoryName.trim();
    if (!label) return;
    const cat: MenuCategory = {
      id: sanitizeId(label, 'cat'),
      label: label.slice(0, LIMITS.categoryLabelMax),
      sortOrder: categories.length,
    };
    try {
      await createOrUpdateCategory(activeRestaurant.slug, cat, user.uid, true);
      setCategories((prev) => [...prev, cat]);
      setNewCategoryName('');
      onRestaurantMutated(activeRestaurant.slug);
      flashNotice(`Added category "${cat.label}"`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not add category.');
    }
  };

  const handleRenameCategory = async (cat: MenuCategory) => {
    if (!user || !activeRestaurant) return;
    const nextLabel = catDrafts[cat.id]?.trim();
    if (!nextLabel) return;
    const updated: MenuCategory = { ...cat, label: nextLabel.slice(0, LIMITS.categoryLabelMax) };
    try {
      await createOrUpdateCategory(activeRestaurant.slug, updated, user.uid, false);
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? updated : c)));
      setCatDrafts((prev) => {
        const next = { ...prev };
        delete next[cat.id];
        return next;
      });
      setSavedCatId(cat.id);
      setTimeout(() => setSavedCatId((curr) => (curr === cat.id ? null : curr)), 1500);
      onRestaurantMutated(activeRestaurant.slug);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not rename category.');
    }
  };

  const handleMoveCategory = async (idx: number, dir: -1 | 1) => {
    if (!activeRestaurant) return;
    const target = idx + dir;
    if (target < 0 || target >= categories.length) return;
    const next = [...categories];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    const reindexed = next.map((c, i) => ({ ...c, sortOrder: i }));
    setCategories(reindexed);
    try {
      await reorderCategoriesInCloud(activeRestaurant.slug, reindexed);
      onRestaurantMutated(activeRestaurant.slug);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not reorder categories.');
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    if (!activeRestaurant || categories.length <= 1) return;
    const remaining = categories.filter((c) => c.id !== catId);
    const fallbackId = remaining[0].id;
    const toMove = items.filter((i) => i.category === catId);
    try {
      await deleteCategoryAndReassign(activeRestaurant.slug, catId, fallbackId, toMove);
      setCategories(remaining);
      setItems((prev) =>
        prev.map((i) => (i.category === catId ? { ...i, category: fallbackId } : i))
      );
      setConfirmDeleteCatId(null);
      if (catFilter === catId) setCatFilter('all');
      onRestaurantMutated(activeRestaurant.slug);
      flashNotice('Category removed.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete category.');
    }
  };

  // Branding handlers
  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRestaurant || !brandDraft) return;
    if (!brandDraft.name.trim()) {
      setActionError('Restaurant name is required.');
      return;
    }
    if (!isValidHexColor(brandDraft.accentColor)) {
      setActionError('Accent color must be a valid 6-digit hex code like #D49A2A.');
      return;
    }
    if (!isValidHttpOrLocalUrl(brandDraft.heroImageUrl)) {
      setActionError('Hero image must be a valid https:// URL or preset path.');
      return;
    }

    setBusyAction(true);
    setActionError(null);
    try {
      await updateRestaurantSettings(activeRestaurant.slug, {
        name: brandDraft.name,
        tagline: brandDraft.tagline,
        location: brandDraft.location,
        phone: brandDraft.phone,
        hours: brandDraft.hours,
        heroImageUrl: brandDraft.heroImageUrl,
        heroSteam: brandDraft.heroSteam,
        accentColor: brandDraft.accentColor,
        isPublished: brandDraft.isPublished,
      });
      setRestaurants((prev) =>
        prev
          .map((r) => (r.slug === activeRestaurant.slug ? { ...brandDraft } : r))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      onRestaurantMutated(activeRestaurant.slug);
      flashNotice('Branding & settings saved!');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save branding.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteRestaurant = async () => {
    if (!activeRestaurant || deleteConfirmSlug !== activeRestaurant.slug) return;
    setBusyAction(true);
    setActionError(null);
    const removedSlug = activeRestaurant.slug;
    try {
      await deleteRestaurant(removedSlug);
      const nextList = restaurants.filter((r) => r.slug !== removedSlug);
      setRestaurants(nextList);
      const nextSlug = nextList[0]?.slug ?? null;
      setSelectedSlug(nextSlug);
      navigateToRoute({ view: 'admin', slug: nextSlug }, true);
      setDeleteConfirmSlug('');
      onRestaurantMutated(removedSlug);
      flashNotice(`Deleted "/${removedSlug}"`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete restaurant.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteFeedbackEntry = async (id: string) => {
    if (!activeRestaurant) return;
    try {
      await deleteRestaurantFeedback(activeRestaurant.slug, id);
      setFeedback((prev) => prev.filter((f) => f.id !== id));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete feedback.');
    }
  };

  // Sign-In Gate
  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F4F0] text-[#141414] dark:bg-[#0D0D0D] dark:text-white">
        <p className="text-sm font-medium text-[#6B6760] dark:text-[#9CA3AF]">Loading dashboard...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F4F0] px-4 py-12 text-[#141414] dark:bg-[#0D0D0D] dark:text-white">
        <div className="w-full max-w-md rounded-3xl border border-[#DFDBD3] bg-white p-8 text-center shadow-2xl dark:border-[#2A2A2A] dark:bg-[#161616]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D49A2A]/16 text-[#B87D14] dark:text-[#E0A82E]">
            <Store className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="font-display mt-5 text-2xl font-extrabold tracking-[-0.02em]">
            Master Dashboard
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#6B6760] dark:text-[#9CA3AF]">
            Sign in with Google to create and manage multiple restaurants, URL slugs, prices, and
            scannable QR menus from one place.
          </p>

          {authError && (
            <p className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
              {authError}
            </p>
          )}

          <button
            type="button"
            onClick={handleSignIn}
            className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#D49A2A] font-display text-sm font-bold text-[#0D0D0D] transition-colors hover:bg-[#E0A82E]"
          >
            <span>Sign in with Google</span>
          </button>

          <button
            type="button"
            onClick={() => onBackToMenu(DEFAULT_FLAGSHIP_SLUG)}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B6760] hover:text-[#141414] dark:text-[#9CA3AF] dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to RIO COFFEE menu</span>
          </button>
        </div>
      </div>
    );
  }

  const publicUrl = activeRestaurant
    ? buildTenantMenuUrl(getDefaultQrBaseUrl(SHARED_APP_URL), activeRestaurant.slug)
    : '';

  return (
    <div className="min-h-screen bg-[#F6F4F0] text-[#141414] dark:bg-[#0D0D0D] dark:text-[#F5F5F5]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E5E2DC] bg-white/95 backdrop-blur-md dark:border-[#222222] dark:bg-[#121212]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => onBackToMenu(activeRestaurant?.slug ?? DEFAULT_FLAGSHIP_SLUG)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] text-[#4B4740] transition-colors hover:border-[#D49A2A] dark:border-[#2A2A2A] dark:bg-[#1A1A1A] dark:text-[#CFCBC4]"
              aria-label="Back to menu"
              title="Back to menu"
            >
              <ArrowLeft className="h-4.5 w-4.5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display truncate text-base font-extrabold tracking-[-0.015em] sm:text-lg">
                Master Dashboard
              </h1>
              <p className="truncate text-[11.5px] text-[#6B6760] dark:text-[#9CA3AF]">
                {restaurants.length} {restaurants.length === 1 ? 'restaurant' : 'restaurants'} ·{' '}
                {user.email}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#D49A2A] px-3.5 font-display text-xs font-bold text-[#0D0D0D] transition-colors hover:bg-[#E0A82E] sm:text-[13px]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
              <span className="hidden sm:inline">New Restaurant</span>
              <span className="sm:hidden">New</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] text-[#B87D14] dark:border-[#2A2A2A] dark:bg-[#1A1A1A] dark:text-[#E0A82E]"
            >
              {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => void signOutUser()}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] text-[#4B4740] transition-colors hover:border-red-500/60 hover:text-red-600 dark:border-[#2A2A2A] dark:bg-[#1A1A1A] dark:text-[#CFCBC4]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {notice && (
          <div className="mb-4 rounded-xl border border-[#2E7D41]/40 bg-[#2E7D41]/12 px-4 py-2.5 text-sm font-medium text-[#2E7D41] dark:text-[#66C27C]">
            {notice}
          </div>
        )}
        {actionError && (
          <div className="mb-4 flex items-center justify-between gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-700 dark:text-red-300">
            <span className="min-w-0 truncate">{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="shrink-0 text-xs font-bold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* One-click cloud import for RIO COFFEE if not yet created in Firestore */}
        {!loadingList && !hasRioCoffee && (
          <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#D49A2A]/45 bg-[#D49A2A]/10 p-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-sm font-bold text-[#141414] dark:text-white">
                Sync RIO COFFEE to your cloud dashboard
              </h2>
              <p className="mt-0.5 text-xs text-[#5E5A53] dark:text-[#CFCBC4]">
                Imports all 6 categories and 115 exact ETB items under{' '}
                <strong className="text-[#9A6608] dark:text-[#E0A82E]">/rio-coffee</strong> so you
                can edit prices and share its QR code across devices.
              </p>
            </div>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void handleSeedRio()}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#D49A2A] px-4 font-display text-xs font-bold text-[#0D0D0D] hover:bg-[#E0A82E] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busyAction ? 'animate-spin' : ''}`} />
              <span>{busyAction ? 'Syncing...' : 'Sync RIO COFFEE (115 items)'}</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
          {/* Sidebar: Restaurant Switcher */}
          <aside className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#6B6760] dark:text-[#9CA3AF]">
                Your Restaurants
              </h2>
              <span className="tabular-nums text-xs font-semibold text-[#6B6760] dark:text-[#9CA3AF]">
                {restaurants.length}
              </span>
            </div>

            {loadingList ? (
              <p className="rounded-2xl border border-[#DFDBD3] bg-white p-4 text-xs text-[#6B6760] dark:border-[#242424] dark:bg-[#161616]">
                Loading restaurants...
              </p>
            ) : restaurants.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DFDBD3] bg-white p-5 text-center dark:border-[#2A2A2A] dark:bg-[#161616]">
                <Store className="mx-auto h-7 w-7 text-[#D49A2A]" />
                <p className="mt-2 text-sm font-bold">No restaurants yet</p>
                <p className="mt-1 text-xs text-[#6B6760] dark:text-[#9CA3AF]">
                  Sync RIO COFFEE above or create your first restaurant.
                </p>
              </div>
            ) : (
              <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
                {restaurants.map((rest) => {
                  const active = rest.slug === selectedSlug;
                  return (
                    <button
                      key={rest.slug}
                      type="button"
                      onClick={() => handleSelectSlug(rest.slug)}
                      className={`flex min-w-[210px] shrink-0 items-center justify-between gap-2.5 rounded-2xl border p-3 text-left transition-all lg:min-w-0 ${
                        active
                          ? 'border-[#D49A2A] bg-white shadow-sm dark:bg-[#1A1A1A]'
                          : 'border-[#E5E2DC] bg-white/70 hover:border-[#D49A2A]/50 dark:border-[#242424] dark:bg-[#141414]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-9 w-9 shrink-0 rounded-xl font-display flex items-center justify-center text-xs font-extrabold text-[#0D0D0D]"
                          style={{ backgroundColor: rest.accentColor || '#D49A2A' }}
                        >
                          {rest.name.slice(0, 2).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-bold text-[#141414] dark:text-white">
                            {rest.name}
                          </p>
                          <p className="truncate text-[11.5px] text-[#6B6760] dark:text-[#9CA3AF]">
                            /{rest.slug}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                          rest.isPublished ? 'bg-[#2E7D41]' : 'bg-[#9CA3AF]'
                        }`}
                        title={rest.isPublished ? 'Published' : 'Draft'}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Main Workspace */}
          <section className="min-w-0 rounded-3xl border border-[#E5E2DC] bg-white p-4 shadow-sm dark:border-[#242424] dark:bg-[#161616] sm:p-6">
            {!activeRestaurant ? (
              <div className="py-16 text-center">
                <QrCode className="mx-auto h-10 w-10 text-[#D49A2A] opacity-80" />
                <h2 className="font-display mt-3 text-lg font-bold">
                  Select or create a restaurant
                </h2>
                <p className="mt-1 text-sm text-[#6B6760] dark:text-[#9CA3AF]">
                  Manage menus, categories, prices, branding, and QR codes for every location from
                  this dashboard.
                </p>
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(true)}
                  className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-xl bg-[#D49A2A] px-5 font-display text-sm font-bold text-[#0D0D0D] hover:bg-[#E0A82E]"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.5} />
                  <span>Add New Restaurant</span>
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Active Restaurant Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ECE9E2] pb-4 dark:border-[#262626]">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-extrabold tracking-[-0.02em]">
                        {activeRestaurant.name}
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          activeRestaurant.isPublished
                            ? 'bg-[#2E7D41]/15 text-[#2E7D41] dark:text-[#66C27C]'
                            : 'bg-[#ECE9E2] text-[#6B6760] dark:bg-[#262626] dark:text-[#9CA3AF]'
                        }`}
                      >
                        {activeRestaurant.isPublished ? 'Live' : 'Draft'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#6B6760] dark:text-[#9CA3AF]">
                      Slug: <span className="font-semibold">/{activeRestaurant.slug}</span> ·{' '}
                      {items.length} items · {categories.length} categories
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('qr_feedback')}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3 text-xs font-semibold text-[#141414] hover:border-[#D49A2A] dark:border-[#2E2E2E] dark:bg-[#1F1F1F] dark:text-white"
                    >
                      <QrCode className="h-3.5 w-3.5 text-[#D49A2A]" />
                      <span>QR Code</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onBackToMenu(activeRestaurant.slug)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#D49A2A] px-3.5 font-display text-xs font-bold text-[#0D0D0D] hover:bg-[#E0A82E]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>View Live Menu</span>
                    </button>
                  </div>
                </div>

                {/* Tabs */}
                <div className="no-scrollbar flex gap-2 overflow-x-auto">
                  {(
                    [
                      { id: 'items', label: `Items & Prices (${items.length})` },
                      { id: 'categories', label: `Categories (${categories.length})` },
                      { id: 'branding', label: 'Branding & URL' },
                      { id: 'qr_feedback', label: `QR & Feedback (${feedback.length})` },
                    ] as Array<{ id: DashboardTab; label: string }>
                  ).map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id);
                          setItemForm(null);
                        }}
                        className={`h-10 shrink-0 whitespace-nowrap rounded-xl px-4 text-xs font-bold transition-colors ${
                          active
                            ? 'bg-[#D49A2A] text-[#0D0D0D]'
                            : 'border border-[#DFDBD3] bg-[#FAF9F7] text-[#4B4740] hover:border-[#D49A2A]/60 dark:border-[#2A2A2A] dark:bg-[#1C1C1C] dark:text-[#CFCBC4]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {loadingMenu ? (
                  <p className="py-12 text-center text-sm text-[#6B6760] dark:text-[#9CA3AF]">
                    Loading menu...
                  </p>
                ) : activeTab === 'items' ? (
                  itemForm ? (
                    <form onSubmit={handleSubmitItem} className="space-y-4">
                      <button
                        type="button"
                        onClick={() => setItemForm(null)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B6760] hover:text-[#141414] dark:text-[#9CA3AF] dark:hover:text-white"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Back to items</span>
                      </button>

                      <div className="flex flex-col gap-4 rounded-2xl border border-[#E5E2DC] bg-[#FAF9F7] p-3.5 dark:border-[#262626] dark:bg-[#1A1A1A] sm:flex-row">
                        <div className="relative mx-auto h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-[#E5E2DC] bg-[#141414] dark:border-[#2E2E2E] sm:mx-0">
                          <MenuVisual
                            imageUrl={itemForm.imageUrl}
                            title={itemForm.title || 'Preview'}
                            priority
                          />
                          <SteamOverlay active={itemForm.isHotDrink} intensity="card" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-2">
                          <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                            Photo URL or select a studio photo below
                          </label>
                          <input
                            type="text"
                            dir="ltr"
                            maxLength={LIMITS.urlMax}
                            value={itemForm.imageUrl}
                            onChange={(e) =>
                              setItemForm((prev) =>
                                prev ? { ...prev, imageUrl: e.target.value } : prev
                              )
                            }
                            placeholder="https://..."
                            className="h-10 w-full rounded-xl border border-[#DFDBD3] bg-white px-3 text-xs text-[#141414] focus:border-[#D49A2A] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#111111] dark:text-white"
                          />
                          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                            {PHOTO_PRESETS.map((preset) => (
                              <button
                                key={preset.id}
                                type="button"
                                title={preset.label}
                                onClick={() =>
                                  setItemForm((prev) =>
                                    prev ? { ...prev, imageUrl: preset.url } : prev
                                  )
                                }
                                className={`aspect-square overflow-hidden rounded-md border-2 ${
                                  itemForm.imageUrl === preset.url
                                    ? 'border-[#D49A2A]'
                                    : 'border-transparent opacity-75 hover:opacity-100'
                                }`}
                              >
                                <img
                                  src={preset.url}
                                  alt={preset.label}
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                            Item name *
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={LIMITS.itemTitleMax}
                            value={itemForm.title}
                            onChange={(e) =>
                              setItemForm((prev) =>
                                prev ? { ...prev, title: e.target.value } : prev
                              )
                            }
                            className="mt-1 h-11 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3.5 text-sm dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                            Category *
                          </label>
                          <select
                            value={itemForm.category}
                            onChange={(e) =>
                              setItemForm((prev) =>
                                prev ? { ...prev, category: e.target.value } : prev
                              )
                            }
                            className="mt-1 h-11 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3 text-sm dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                              Price (ETB) *
                            </label>
                            <input
                              type="number"
                              required
                              min="0"
                              step="0.01"
                              value={itemForm.price}
                              onChange={(e) =>
                                setItemForm((prev) =>
                                  prev ? { ...prev, price: e.target.value } : prev
                                )
                              }
                              className="mt-1 h-11 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3 text-sm tabular-nums dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                              Prep (min)
                            </label>
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={itemForm.prepMinutes}
                              onChange={(e) =>
                                setItemForm((prev) =>
                                  prev ? { ...prev, prepMinutes: e.target.value } : prev
                                )
                              }
                              className="mt-1 h-11 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3 text-sm tabular-nums dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
                            />
                          </div>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                            Short description
                          </label>
                          <input
                            type="text"
                            maxLength={LIMITS.shortDescMax}
                            value={itemForm.shortDesc}
                            onChange={(e) =>
                              setItemForm((prev) =>
                                prev ? { ...prev, shortDesc: e.target.value } : prev
                              )
                            }
                            className="mt-1 h-11 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3.5 text-sm dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                            Full description
                          </label>
                          <textarea
                            rows={2}
                            maxLength={LIMITS.fullDescMax}
                            value={itemForm.fullDesc}
                            onChange={(e) =>
                              setItemForm((prev) =>
                                prev ? { ...prev, fullDesc: e.target.value } : prev
                              )
                            }
                            className="mt-1 w-full resize-none rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3.5 py-2.5 text-sm dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() =>
                            setItemForm((p) => (p ? { ...p, isHotDrink: !p.isHotDrink } : p))
                          }
                          aria-pressed={itemForm.isHotDrink}
                          className={`flex h-11 items-center justify-between rounded-xl border px-3.5 text-xs font-semibold ${
                            itemForm.isHotDrink
                              ? 'border-[#D49A2A] bg-[#D49A2A]/15 text-[#9A6608] dark:text-[#E0A82E]'
                              : 'border-[#DFDBD3] bg-[#F7F5F1] text-[#5E5A53] dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-[#9CA3AF]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            <Flame className="h-4 w-4" />
                            <span>Hot drink (subtle steam)</span>
                          </span>
                          <span>{itemForm.isHotDrink ? 'ON' : 'OFF'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setItemForm((p) => (p ? { ...p, isFasting: !p.isFasting } : p))
                          }
                          aria-pressed={itemForm.isFasting}
                          className={`flex h-11 items-center justify-between rounded-xl border px-3.5 text-xs font-semibold ${
                            itemForm.isFasting
                              ? 'border-[#2E7D41] bg-[#2E7D41]/15 text-[#2E7D41] dark:text-[#66C27C]'
                              : 'border-[#DFDBD3] bg-[#F7F5F1] text-[#5E5A53] dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-[#9CA3AF]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            <Leaf className="h-4 w-4" />
                            <span>Fasting friendly</span>
                          </span>
                          <span>{itemForm.isFasting ? 'ON' : 'OFF'}</span>
                        </button>
                      </div>

                      <div className="flex justify-end gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() => setItemForm(null)}
                          className="h-10 rounded-xl border border-[#DFDBD3] px-4 text-sm font-semibold text-[#4B4740] dark:border-[#2E2E2E] dark:text-[#CFCBC4]"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={busyAction}
                          className="h-10 rounded-xl bg-[#D49A2A] px-5 font-display text-sm font-bold text-[#0D0D0D] hover:bg-[#E0A82E] disabled:opacity-60"
                        >
                          {itemForm.id ? 'Save Item' : 'Add to Menu'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-3.5">
                      <div className="flex flex-col gap-2.5 sm:flex-row">
                        <div className="relative flex-1">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A857C]" />
                          <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search items..."
                            className="h-10 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] pl-9 pr-3 text-sm dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
                          />
                        </div>
                        <select
                          value={catFilter}
                          onChange={(e) => setCatFilter(e.target.value)}
                          className="h-10 rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3 text-sm dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white sm:w-48"
                        >
                          <option value="all">All categories</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={categories.length === 0}
                          onClick={openAddItem}
                          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#D49A2A] px-4 font-display text-sm font-bold text-[#0D0D0D] hover:bg-[#E0A82E] disabled:opacity-50"
                        >
                          <Plus className="h-4 w-4" strokeWidth={2.5} />
                          <span>Add item</span>
                        </button>
                      </div>

                      {activeRestaurant.slug === DEFAULT_FLAGSHIP_SLUG && items.length === 0 && (
                        <button
                          type="button"
                          onClick={() => void handleResyncRio()}
                          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D49A2A] px-4 text-xs font-bold text-[#9A6608] dark:text-[#E0A82E]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Restore 115 Default RIO COFFEE Items</span>
                        </button>
                      )}

                      <div className="space-y-2">
                        {filteredItems.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-[#DFDBD3] py-10 text-center text-sm text-[#6B6760] dark:border-[#2E2E2E] dark:text-[#9CA3AF]">
                            No items found. Add your first item above.
                          </p>
                        ) : (
                          filteredItems.map((item) => {
                            const draft = priceDrafts[item.id];
                            const val = draft !== undefined ? draft : String(item.price);
                            const dirty = draft !== undefined && draft !== String(item.price);
                            const saved = savedPriceId === item.id;
                            return (
                              <div
                                key={item.id}
                                className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[#E5E2DC] bg-[#FAF9F7] p-2.5 dark:border-[#242424] dark:bg-[#1A1A1A] sm:flex-nowrap"
                              >
                                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[#141414]">
                                  <MenuVisual
                                    imageUrl={item.imageUrl}
                                    imgClassName={item.imgClassName}
                                    title={item.title}
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <p className="truncate text-[13.5px] font-bold">{item.title}</p>
                                    {item.isHotDrink && (
                                      <Flame className="h-3.5 w-3.5 shrink-0 text-[#D49A2A]" />
                                    )}
                                    {item.isFasting && (
                                      <Leaf className="h-3.5 w-3.5 shrink-0 text-[#2E7D41] dark:text-[#66C27C]" />
                                    )}
                                  </div>
                                  <p className="truncate text-[11.5px] text-[#6B6760] dark:text-[#9CA3AF]">
                                    {categoryMap.get(item.category)?.label ?? item.category}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <div className="relative">
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={val}
                                      onChange={(e) =>
                                        setPriceDrafts((p) => ({
                                          ...p,
                                          [item.id]: e.target.value,
                                        }))
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' && dirty) {
                                          e.preventDefault();
                                          void handleSaveInlinePrice(item);
                                        }
                                      }}
                                      aria-label={`Price for ${item.title}`}
                                      className="h-9 w-24 rounded-lg border border-[#DFDBD3] bg-white pl-2.5 pr-9 text-xs font-bold tabular-nums dark:border-[#2E2E2E] dark:bg-[#111111] dark:text-[#E0A82E]"
                                    />
                                    <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-[#7A746C]">
                                      ETB
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={!dirty}
                                    onClick={() => void handleSaveInlinePrice(item)}
                                    aria-label={`Save price for ${item.title}`}
                                    className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                                      saved
                                        ? 'border-[#2E7D41] bg-[#2E7D41] text-white'
                                        : dirty
                                          ? 'border-[#D49A2A] bg-[#D49A2A] text-[#0D0D0D]'
                                          : 'border-[#E5E2DC] text-[#B8B2A8] dark:border-[#2A2A2A] dark:text-[#4B4B52]'
                                    }`}
                                  >
                                    <Check className="h-4 w-4" strokeWidth={2.4} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditItem(item)}
                                    aria-label={`Edit ${item.title}`}
                                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DFDBD3] bg-white text-[#4B4740] hover:border-[#D49A2A] dark:border-[#2E2E2E] dark:bg-[#111111] dark:text-[#CFCBC4]"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  {confirmDeleteItemId === item.id ? (
                                    <button
                                      type="button"
                                      onClick={() => void handleDeleteItem(item.id)}
                                      className="h-9 rounded-lg bg-red-600 px-2.5 text-[11px] font-bold text-white"
                                    >
                                      Delete
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteItemId(item.id)}
                                      aria-label={`Delete ${item.title}`}
                                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DFDBD3] bg-white text-[#6B6760] hover:border-red-500/60 hover:text-red-600 dark:border-[#2E2E2E] dark:bg-[#111111] dark:text-[#9CA3AF]"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )
                ) : activeTab === 'categories' ? (
                  <div className="space-y-4">
                    <form onSubmit={(e) => void handleAddCategory(e)} className="flex gap-2">
                      <input
                        type="text"
                        maxLength={LIMITS.categoryLabelMax}
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="New category name (e.g. Desserts)"
                        className="h-11 flex-1 rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3.5 text-sm dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
                      />
                      <button
                        type="submit"
                        disabled={!newCategoryName.trim()}
                        className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[#D49A2A] px-4 font-display text-sm font-bold text-[#0D0D0D] disabled:opacity-50"
                      >
                        <FolderPlus className="h-4 w-4" />
                        <span>Add</span>
                      </button>
                    </form>

                    <div className="space-y-2">
                      {categories.map((cat, idx) => {
                        const count = categoryCounts.get(cat.id) ?? 0;
                        const draft = catDrafts[cat.id];
                        const val = draft !== undefined ? draft : cat.label;
                        const dirty =
                          draft !== undefined && draft.trim() !== '' && draft.trim() !== cat.label;
                        const saved = savedCatId === cat.id;

                        return (
                          <div
                            key={cat.id}
                            className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E5E2DC] bg-[#FAF9F7] p-2.5 dark:border-[#242424] dark:bg-[#1A1A1A] sm:flex-nowrap"
                          >
                            <input
                              type="text"
                              maxLength={LIMITS.categoryLabelMax}
                              value={val}
                              onChange={(e) =>
                                setCatDrafts((p) => ({ ...p, [cat.id]: e.target.value }))
                              }
                              className="h-9 min-w-[140px] flex-1 rounded-lg border border-[#DFDBD3] bg-white px-3 text-sm font-semibold dark:border-[#2E2E2E] dark:bg-[#111111] dark:text-white"
                            />
                            <span className="rounded-full bg-[#ECE9E2] px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[#5E5A53] dark:bg-[#262626] dark:text-[#B5B0A6]">
                              {count}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={!dirty}
                                onClick={() => void handleRenameCategory(cat)}
                                className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                                  saved
                                    ? 'border-[#2E7D41] bg-[#2E7D41] text-white'
                                    : dirty
                                      ? 'border-[#D49A2A] bg-[#D49A2A] text-[#0D0D0D]'
                                      : 'border-[#E5E2DC] text-[#B8B2A8] dark:border-[#2A2A2A] dark:text-[#4B4B52]'
                                }`}
                              >
                                <Check className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => void handleMoveCategory(idx, -1)}
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DFDBD3] bg-white disabled:opacity-40 dark:border-[#2E2E2E] dark:bg-[#111111]"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === categories.length - 1}
                                onClick={() => void handleMoveCategory(idx, 1)}
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DFDBD3] bg-white disabled:opacity-40 dark:border-[#2E2E2E] dark:bg-[#111111]"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              {confirmDeleteCatId === cat.id ? (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteCategory(cat.id)}
                                  className="h-9 rounded-lg bg-red-600 px-2.5 text-[11px] font-bold text-white"
                                >
                                  Confirm ({count})
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={categories.length <= 1}
                                  onClick={() => setConfirmDeleteCatId(cat.id)}
                                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DFDBD3] bg-white text-[#6B6760] hover:text-red-600 disabled:opacity-40 dark:border-[#2E2E2E] dark:bg-[#111111]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : activeTab === 'branding' && brandDraft ? (
                  <div className="space-y-6">
                    <form onSubmit={(e) => void handleSaveBranding(e)} className="space-y-4">
                      {/* URL slug readout */}
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DFDBD3] bg-[#FAF9F7] p-3.5 dark:border-[#262626] dark:bg-[#1A1A1A]">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6760] dark:text-[#9CA3AF]">
                            Public URL Slug
                          </p>
                          <p className="truncate text-sm font-bold text-[#141414] dark:text-white">
                            {publicUrl}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(publicUrl);
                              setCopiedSlug(true);
                              setTimeout(() => setCopiedSlug(false), 1800);
                            } catch {
                              setCopiedSlug(false);
                            }
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#DFDBD3] bg-white px-3 text-xs font-semibold dark:border-[#2E2E2E] dark:bg-[#111111]"
                        >
                          {copiedSlug ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#2E7D41]" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5 text-[#D49A2A]" />
                              <span>Copy URL</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                            Restaurant name *
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={LIMITS.restaurantNameMax}
                            value={brandDraft.name}
                            onChange={(e) =>
                              setBrandDraft((p) => (p ? { ...p, name: e.target.value } : p))
                            }
                            className="mt-1 h-11 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3.5 text-sm dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                            Tagline
                          </label>
                          <input
                            type="text"
                            maxLength={LIMITS.taglineMax}
                            value={brandDraft.tagline}
                            onChange={(e) =>
                              setBrandDraft((p) => (p ? { ...p, tagline: e.target.value } : p))
                            }
                            className="mt-1 h-11 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3.5 text-sm dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                            Phone
                          </label>
                          <input
                            type="text"
                            maxLength={LIMITS.phoneMax}
                            value={brandDraft.phone}
                            onChange={(e) =>
                              setBrandDraft((p) => (p ? { ...p, phone: e.target.value } : p))
                            }
                            className="mt-1 h-11 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3.5 text-sm dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                            Location
                          </label>
                          <input
                            type="text"
                            maxLength={LIMITS.locationMax}
                            value={brandDraft.location}
                            onChange={(e) =>
                              setBrandDraft((p) => (p ? { ...p, location: e.target.value } : p))
                            }
                            className="mt-1 h-11 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3.5 text-sm dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                            Opening hours
                          </label>
                          <input
                            type="text"
                            maxLength={LIMITS.hoursMax}
                            value={brandDraft.hours}
                            onChange={(e) =>
                              setBrandDraft((p) => (p ? { ...p, hours: e.target.value } : p))
                            }
                            className="mt-1 h-11 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3.5 text-sm dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
                          />
                        </div>
                      </div>

                      {/* Hero banner picker */}
                      <div>
                        <span className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                          Hero banner photo
                        </span>
                        <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                          {HERO_PRESETS.map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() =>
                                setBrandDraft((p) =>
                                  p
                                    ? {
                                        ...p,
                                        heroImageUrl: preset.url,
                                        heroSteam: preset.hasSteam,
                                      }
                                    : p
                                )
                              }
                              className={`overflow-hidden rounded-xl border-2 text-left transition-all ${
                                brandDraft.heroImageUrl === preset.url
                                  ? 'border-[#D49A2A]'
                                  : 'border-transparent opacity-80 hover:opacity-100'
                              }`}
                            >
                              <img
                                src={preset.url}
                                alt={preset.label}
                                className="h-16 w-full object-cover"
                              />
                              <p className="truncate bg-[#F7F5F1] px-2 py-1 text-[10.5px] font-semibold dark:bg-[#1A1A1A]">
                                {preset.label}
                              </p>
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          dir="ltr"
                          maxLength={LIMITS.urlMax}
                          value={brandDraft.heroImageUrl}
                          onChange={(e) =>
                            setBrandDraft((p) =>
                              p ? { ...p, heroImageUrl: e.target.value } : p
                            )
                          }
                          placeholder="Or paste custom https:// hero banner URL"
                          className="mt-2.5 h-10 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3 text-xs dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <span className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                            Accent color
                          </span>
                          <div className="mt-2 flex items-center gap-2">
                            {ACCENT_PRESETS.map((preset) => (
                              <button
                                key={preset.hex}
                                type="button"
                                onClick={() =>
                                  setBrandDraft((p) =>
                                    p ? { ...p, accentColor: preset.hex } : p
                                  )
                                }
                                title={preset.label}
                                className={`h-7 w-7 rounded-full border-2 ${
                                  brandDraft.accentColor.toUpperCase() === preset.hex
                                    ? 'border-white ring-2 ring-[#D49A2A]'
                                    : 'border-transparent'
                                }`}
                                style={{ backgroundColor: preset.hex }}
                              />
                            ))}
                            <input
                              type="text"
                              dir="ltr"
                              maxLength={7}
                              value={brandDraft.accentColor}
                              onChange={(e) =>
                                setBrandDraft((p) =>
                                  p ? { ...p, accentColor: e.target.value } : p
                                )
                              }
                              className="h-8 w-24 rounded-lg border border-[#DFDBD3] bg-[#F7F5F1] px-2 text-xs font-mono dark:border-[#2E2E2E] dark:bg-[#1A1A1A]"
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setBrandDraft((p) => (p ? { ...p, heroSteam: !p.heroSteam } : p))
                            }
                            aria-pressed={brandDraft.heroSteam}
                            className={`h-10 rounded-xl border px-3 text-xs font-semibold ${
                              brandDraft.heroSteam
                                ? 'border-[#D49A2A] bg-[#D49A2A]/15 text-[#9A6608] dark:text-[#E0A82E]'
                                : 'border-[#DFDBD3] text-[#6B6760] dark:border-[#2E2E2E] dark:text-[#9CA3AF]'
                            }`}
                          >
                            Hero steam: {brandDraft.heroSteam ? 'ON' : 'OFF'}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setBrandDraft((p) =>
                                p ? { ...p, isPublished: !p.isPublished } : p
                              )
                            }
                            aria-pressed={brandDraft.isPublished}
                            className={`h-10 rounded-xl border px-3 text-xs font-bold ${
                              brandDraft.isPublished
                                ? 'border-[#2E7D41] bg-[#2E7D41]/15 text-[#2E7D41] dark:text-[#66C27C]'
                                : 'border-[#DFDBD3] text-[#6B6760] dark:border-[#2E2E2E] dark:text-[#9CA3AF]'
                            }`}
                          >
                            {brandDraft.isPublished ? 'Published' : 'Draft'}
                          </button>
                        </div>
                      </div>

                      <div className="flex justify-end pt-2">
                        <button
                          type="submit"
                          disabled={busyAction}
                          className="h-11 rounded-xl bg-[#D49A2A] px-6 font-display text-sm font-bold text-[#0D0D0D] hover:bg-[#E0A82E] disabled:opacity-60"
                        >
                          {busyAction ? 'Saving...' : 'Save Branding'}
                        </button>
                      </div>
                    </form>

                    {/* Danger Zone */}
                    <div className="rounded-2xl border border-red-500/35 bg-red-500/5 p-4">
                      <h3 className="font-display text-sm font-bold text-red-700 dark:text-red-300">
                        Delete Restaurant
                      </h3>
                      <p className="mt-1 text-xs text-[#5E5A53] dark:text-[#CFCBC4]">
                        Permanently removes <strong>/{activeRestaurant.slug}</strong> and all of its
                        categories, items, and feedback. Type the slug to confirm.
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          dir="ltr"
                          value={deleteConfirmSlug}
                          onChange={(e) => setDeleteConfirmSlug(e.target.value)}
                          placeholder={activeRestaurant.slug}
                          className="h-10 flex-1 rounded-xl border border-red-500/35 bg-white px-3 text-xs dark:bg-[#111111] dark:text-white"
                        />
                        <button
                          type="button"
                          disabled={busyAction || deleteConfirmSlug !== activeRestaurant.slug}
                          onClick={() => void handleDeleteRestaurant()}
                          className="h-10 rounded-xl bg-red-600 px-4 text-xs font-bold text-white disabled:opacity-40"
                        >
                          Delete Permanently
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-[300px_minmax(0,1fr)]">
                    <div className="rounded-2xl border border-[#E5E2DC] bg-[#FAF9F7] p-4 dark:border-[#262626] dark:bg-[#1A1A1A]">
                      <h3 className="font-display mb-3 text-sm font-bold">
                        QR Code · /{activeRestaurant.slug}
                      </h3>
                      <QrCodeCard
                        restaurantName={activeRestaurant.name}
                        slug={activeRestaurant.slug}
                        accentColor={activeRestaurant.accentColor}
                        compact
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-sm font-bold">
                          Customer Feedback ({feedback.length})
                        </h3>
                        {averageRating && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#D49A2A]/15 px-2.5 py-1 text-xs font-bold text-[#9A6608] dark:text-[#E0A82E]">
                            <Star className="h-3.5 w-3.5 fill-current" />
                            <span>{averageRating} / 5</span>
                          </span>
                        )}
                      </div>

                      {feedback.length === 0 ? (
                        <p className="rounded-2xl border border-dashed border-[#DFDBD3] py-12 text-center text-sm text-[#6B6760] dark:border-[#2E2E2E] dark:text-[#9CA3AF]">
                          No guest feedback yet for this restaurant.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {feedback.map((entry) => (
                            <div
                              key={entry.id}
                              className="flex items-start justify-between gap-3 rounded-xl border border-[#E5E2DC] bg-[#FAF9F7] p-3.5 dark:border-[#242424] dark:bg-[#1A1A1A]"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1 text-[#D49A2A]">
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <Star
                                      key={n}
                                      className={`h-3.5 w-3.5 ${
                                        n <= entry.rating ? 'fill-current' : 'opacity-25'
                                      }`}
                                    />
                                  ))}
                                  <span className="ml-2 text-[11px] text-[#6B6760] dark:text-[#9CA3AF]">
                                    {new Date(entry.createdAtMs).toLocaleDateString()}
                                  </span>
                                </div>
                                {entry.comment && (
                                  <p className="mt-1.5 text-sm text-[#2A2A2A] dark:text-[#E5E5E5]">
                                    {entry.comment}
                                  </p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleDeleteFeedbackEntry(entry.id)}
                                aria-label="Delete feedback"
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6B6760] hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>

      <CreateRestaurantModal
        isOpen={isCreateOpen}
        existingSlugs={restaurants.map((r) => r.slug)}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreateRestaurant}
      />
    </div>
  );
}
