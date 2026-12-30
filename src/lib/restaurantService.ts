import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { DEFAULT_CATEGORIES, DEFAULT_MENU_ITEMS } from '../data/menuData';
import { DEFAULT_RESTAURANT, TENANT_TEMPLATES } from '../data/templates';
import type {
  FeedbackEntry,
  LanguageCode,
  MenuCategory,
  MenuItem,
  Restaurant,
  TenantTemplateId,
} from '../types/menu';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ALLOWED_TRANSLATION_KEYS,
  clampStr,
  isValidHexColor,
  isValidHttpOrLocalUrl,
  isValidSlug,
  LIMITS,
} from './validation';

function sanitizeTranslations(
  raw?: Partial<Record<LanguageCode, string>>
): Record<string, string> | undefined {
  if (!raw) return undefined;
  const out: Record<string, string> = {};
  for (const key of ALLOWED_TRANSLATION_KEYS) {
    const val = raw[key];
    if (typeof val === 'string' && val.trim()) {
      out[key] = clampStr(val, LIMITS.categoryLabelMax);
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function buildCategoryPayload(cat: MenuCategory, ownerId: string, sortOrder: number) {
  const translations = sanitizeTranslations(cat.translations);
  const payload: Record<string, unknown> = {
    id: clampStr(cat.id, LIMITS.idMax),
    label: clampStr(cat.label, LIMITS.categoryLabelMax) || 'Category',
    sortOrder: Math.max(0, Math.min(1000, Math.round(sortOrder))),
    ownerId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (translations) {
    payload.translations = translations;
  }
  return payload;
}

function buildItemPayload(item: MenuItem, ownerId: string, sortOrder: number) {
  const safeUrl = isValidHttpOrLocalUrl(item.imageUrl)
    ? clampStr(item.imageUrl, LIMITS.urlMax)
    : '';
  const safePrice = Number.isFinite(item.price)
    ? Math.max(0, Math.min(LIMITS.maxPrice, Math.round(item.price * 100) / 100))
    : 0;
  const safePrep = Number.isFinite(item.prepMinutes)
    ? Math.max(1, Math.min(LIMITS.maxPrepMinutes, Math.round(item.prepMinutes)))
    : 5;

  const payload: Record<string, unknown> = {
    id: clampStr(item.id, LIMITS.idMax),
    category: clampStr(item.category, LIMITS.idMax),
    title: clampStr(item.title, LIMITS.itemTitleMax) || 'Menu Item',
    price: safePrice,
    prepMinutes: safePrep,
    isHotDrink: Boolean(item.isHotDrink),
    isFasting: Boolean(item.isFasting),
    imageUrl: safeUrl,
    shortDesc: clampStr(item.shortDesc, LIMITS.shortDescMax),
    fullDesc: clampStr(item.fullDesc, LIMITS.fullDescMax),
    sortOrder: Math.max(0, Math.min(10000, Math.round(sortOrder))),
    ownerId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (item.imgClassName && item.imgClassName.trim()) {
    payload.imgClassName = clampStr(item.imgClassName, LIMITS.imgClassNameMax);
  }
  return payload;
}

export async function fetchOwnerRestaurants(uid: string, isAdmin: boolean): Promise<Restaurant[]> {
  const path = 'restaurants';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Restaurant)
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchRestaurantBySlug(slug: string): Promise<Restaurant | null> {
  if (!isValidSlug(slug)) return null;
  const path = `restaurants/${slug}`;
  try {
    const snap = await getDoc(doc(db, 'restaurants', slug));
    return snap.exists() ? (snap.data() as Restaurant) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchRestaurantMenu(
  slug: string
): Promise<{ categories: MenuCategory[]; items: MenuItem[] }> {
  const catPath = `restaurants/${slug}/categories`;
  const itemPath = `restaurants/${slug}/items`;
  try {
    const [catSnap, itemSnap] = await Promise.all([
      getDocs(query(collection(db, 'restaurants', slug, 'categories'), orderBy('sortOrder'), limit(100))),
      getDocs(query(collection(db, 'restaurants', slug, 'items'), orderBy('sortOrder'), limit(500))),
    ]);

    const categories: MenuCategory[] = catSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        label: String(data.label ?? ''),
        sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
        translations:
          data.translations && typeof data.translations === 'object'
            ? (data.translations as Partial<Record<LanguageCode, string>>)
            : undefined,
      };
    });

    const items: MenuItem[] = itemSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        category: String(data.category ?? ''),
        title: String(data.title ?? ''),
        price: typeof data.price === 'number' ? data.price : 0,
        prepMinutes: typeof data.prepMinutes === 'number' ? data.prepMinutes : 5,
        isHotDrink: Boolean(data.isHotDrink),
        isFasting: Boolean(data.isFasting),
        imageUrl: String(data.imageUrl ?? ''),
        imgClassName: typeof data.imgClassName === 'string' ? data.imgClassName : undefined,
        shortDesc: String(data.shortDesc ?? ''),
        fullDesc: String(data.fullDesc ?? ''),
        sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
      };
    });

    return { categories, items };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `${catPath} | ${itemPath}`);
  }
}

async function writeCategoriesAndItemsBatched(
  slug: string,
  ownerId: string,
  categories: MenuCategory[],
  items: MenuItem[]
): Promise<void> {
  // Firestore writeBatch limit is 500 ops; chunk cleanly at 400.
  const ops: Array<{ type: 'cat' | 'item'; data: MenuCategory | MenuItem; index: number }> = [
    ...categories.map((c, index) => ({ type: 'cat' as const, data: c, index })),
    ...items.map((item, index) => ({ type: 'item' as const, data: item, index })),
  ];

  for (let i = 0; i < ops.length; i += 400) {
    const chunk = ops.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const op of chunk) {
      if (op.type === 'cat') {
        const cat = op.data as MenuCategory;
        const ref = doc(db, 'restaurants', slug, 'categories', cat.id);
        batch.set(ref, buildCategoryPayload(cat, ownerId, cat.sortOrder ?? op.index));
      } else {
        const item = op.data as MenuItem;
        const ref = doc(db, 'restaurants', slug, 'items', item.id);
        batch.set(ref, buildItemPayload(item, ownerId, item.sortOrder ?? op.index));
      }
    }
    await batch.commit();
  }
}

export async function createRestaurant(
  input: Omit<Restaurant, 'ownerId' | 'createdAt' | 'updatedAt'>,
  ownerId: string,
  templateId: TenantTemplateId
): Promise<Restaurant> {
  const slug = input.slug;
  const path = `restaurants/${slug}`;
  if (!isValidSlug(slug)) {
    throw new Error('Slug must be 2–63 lowercase letters, numbers, or hyphens.');
  }

  const restaurantDoc = {
    slug,
    name: clampStr(input.name, LIMITS.restaurantNameMax) || 'New Restaurant',
    tagline: clampStr(input.tagline, LIMITS.taglineMax),
    location: clampStr(input.location, LIMITS.locationMax),
    phone: clampStr(input.phone, LIMITS.phoneMax),
    hours: clampStr(input.hours, LIMITS.hoursMax),
    heroImageUrl: isValidHttpOrLocalUrl(input.heroImageUrl)
      ? clampStr(input.heroImageUrl, LIMITS.urlMax)
      : '',
    heroSteam: Boolean(input.heroSteam),
    accentColor: isValidHexColor(input.accentColor) ? input.accentColor.toUpperCase() : '#D49A2A',
    ownerId,
    isPublished: Boolean(input.isPublished),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(doc(db, 'restaurants', slug));
    if (existing.exists()) {
      throw new Error(`The URL slug "/${slug}" is already taken. Try another slug.`);
    }

    await setDoc(doc(db, 'restaurants', slug), restaurantDoc);

    const template = TENANT_TEMPLATES.find((t) => t.id === templateId) ?? TENANT_TEMPLATES[0];
    if (template.categories.length > 0 || template.items.length > 0) {
      await writeCategoriesAndItemsBatched(slug, ownerId, template.categories, template.items);
    }

    return {
      ...restaurantDoc,
      createdAt: undefined,
      updatedAt: undefined,
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('already taken')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedRioCoffeeToCloud(ownerId: string): Promise<Restaurant> {
  return createRestaurant(
    {
      slug: DEFAULT_RESTAURANT.slug,
      name: DEFAULT_RESTAURANT.name,
      tagline: DEFAULT_RESTAURANT.tagline,
      location: DEFAULT_RESTAURANT.location,
      phone: DEFAULT_RESTAURANT.phone,
      hours: DEFAULT_RESTAURANT.hours,
      heroImageUrl: DEFAULT_RESTAURANT.heroImageUrl,
      heroSteam: DEFAULT_RESTAURANT.heroSteam,
      accentColor: DEFAULT_RESTAURANT.accentColor,
      isPublished: true,
    },
    ownerId,
    'coffee_house'
  );
}

export async function resyncRioCoffeeDefaults(ownerId: string): Promise<void> {
  const path = `restaurants/${DEFAULT_RESTAURANT.slug}`;
  try {
    await writeCategoriesAndItemsBatched(
      DEFAULT_RESTAURANT.slug,
      ownerId,
      DEFAULT_CATEGORIES.map((c, idx) => ({ ...c, sortOrder: idx })),
      DEFAULT_MENU_ITEMS.map((item, idx) => ({ ...item, sortOrder: idx }))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateRestaurantSettings(
  slug: string,
  updates: Partial<
    Pick<
      Restaurant,
      | 'name'
      | 'tagline'
      | 'location'
      | 'phone'
      | 'hours'
      | 'heroImageUrl'
      | 'heroSteam'
      | 'accentColor'
      | 'isPublished'
    >
  >
): Promise<void> {
  const path = `restaurants/${slug}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.name !== undefined) payload.name = clampStr(updates.name, LIMITS.restaurantNameMax);
  if (updates.tagline !== undefined) payload.tagline = clampStr(updates.tagline, LIMITS.taglineMax);
  if (updates.location !== undefined)
    payload.location = clampStr(updates.location, LIMITS.locationMax);
  if (updates.phone !== undefined) payload.phone = clampStr(updates.phone, LIMITS.phoneMax);
  if (updates.hours !== undefined) payload.hours = clampStr(updates.hours, LIMITS.hoursMax);
  if (updates.heroImageUrl !== undefined) {
    payload.heroImageUrl = isValidHttpOrLocalUrl(updates.heroImageUrl)
      ? clampStr(updates.heroImageUrl, LIMITS.urlMax)
      : '';
  }
  if (updates.heroSteam !== undefined) payload.heroSteam = Boolean(updates.heroSteam);
  if (updates.accentColor !== undefined && isValidHexColor(updates.accentColor)) {
    payload.accentColor = updates.accentColor.toUpperCase();
  }
  if (updates.isPublished !== undefined) payload.isPublished = Boolean(updates.isPublished);

  try {
    await updateDoc(doc(db, 'restaurants', slug), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRestaurant(slug: string): Promise<void> {
  const path = `restaurants/${slug}`;
  try {
    const [cats, items, fb] = await Promise.all([
      getDocs(query(collection(db, 'restaurants', slug, 'categories'), limit(500))),
      getDocs(query(collection(db, 'restaurants', slug, 'items'), limit(500))),
      getDocs(query(collection(db, 'restaurants', slug, 'feedback'), limit(500))),
    ]);

    const refs = [
      ...cats.docs.map((d) => d.ref),
      ...items.docs.map((d) => d.ref),
      ...fb.docs.map((d) => d.ref),
    ];

    for (let i = 0; i < refs.length; i += 400) {
      const batch = writeBatch(db);
      for (const ref of refs.slice(i, i + 400)) {
        batch.delete(ref);
      }
      await batch.commit();
    }

    await deleteDoc(doc(db, 'restaurants', slug));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createOrUpdateCategory(
  slug: string,
  cat: MenuCategory,
  ownerId: string,
  isNew: boolean
): Promise<void> {
  const path = `restaurants/${slug}/categories/${cat.id}`;
  try {
    if (isNew) {
      await setDoc(
        doc(db, 'restaurants', slug, 'categories', cat.id),
        buildCategoryPayload(cat, ownerId, cat.sortOrder ?? 0)
      );
    } else {
      const payload: Record<string, unknown> = {
        label: clampStr(cat.label, LIMITS.categoryLabelMax),
        sortOrder: Math.max(0, Math.min(1000, Math.round(cat.sortOrder ?? 0))),
        updatedAt: serverTimestamp(),
      };
      const translations = sanitizeTranslations(cat.translations);
      if (translations) {
        payload.translations = translations;
      }
      await updateDoc(doc(db, 'restaurants', slug, 'categories', cat.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function reorderCategoriesInCloud(
  slug: string,
  categories: MenuCategory[]
): Promise<void> {
  const path = `restaurants/${slug}/categories`;
  try {
    const batch = writeBatch(db);
    categories.forEach((cat, idx) => {
      batch.update(doc(db, 'restaurants', slug, 'categories', cat.id), {
        sortOrder: idx,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCategoryAndReassign(
  slug: string,
  categoryId: string,
  fallbackCategoryId: string,
  itemsToMove: MenuItem[]
): Promise<void> {
  const path = `restaurants/${slug}/categories/${categoryId}`;
  try {
    const batch = writeBatch(db);
    for (const item of itemsToMove) {
      batch.update(doc(db, 'restaurants', slug, 'items', item.id), {
        category: fallbackCategoryId,
        updatedAt: serverTimestamp(),
      });
    }
    batch.delete(doc(db, 'restaurants', slug, 'categories', categoryId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveMenuItemToCloud(
  slug: string,
  item: MenuItem,
  ownerId: string,
  isNew: boolean
): Promise<void> {
  const path = `restaurants/${slug}/items/${item.id}`;
  try {
    if (isNew) {
      await setDoc(
        doc(db, 'restaurants', slug, 'items', item.id),
        buildItemPayload(item, ownerId, item.sortOrder ?? 0)
      );
    } else {
      const safeUrl = isValidHttpOrLocalUrl(item.imageUrl)
        ? clampStr(item.imageUrl, LIMITS.urlMax)
        : '';
      const safePrice = Number.isFinite(item.price)
        ? Math.max(0, Math.min(LIMITS.maxPrice, Math.round(item.price * 100) / 100))
        : 0;
      const safePrep = Number.isFinite(item.prepMinutes)
        ? Math.max(1, Math.min(LIMITS.maxPrepMinutes, Math.round(item.prepMinutes)))
        : 5;

      const payload: Record<string, unknown> = {
        category: clampStr(item.category, LIMITS.idMax),
        title: clampStr(item.title, LIMITS.itemTitleMax),
        price: safePrice,
        prepMinutes: safePrep,
        isHotDrink: Boolean(item.isHotDrink),
        isFasting: Boolean(item.isFasting),
        imageUrl: safeUrl,
        shortDesc: clampStr(item.shortDesc, LIMITS.shortDescMax),
        fullDesc: clampStr(item.fullDesc, LIMITS.fullDescMax),
        sortOrder: Math.max(0, Math.min(10000, Math.round(item.sortOrder ?? 0))),
        updatedAt: serverTimestamp(),
      };
      if (item.imgClassName && item.imgClassName.trim()) {
        payload.imgClassName = clampStr(item.imgClassName, LIMITS.imgClassNameMax);
      }
      await updateDoc(doc(db, 'restaurants', slug, 'items', item.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function updateMenuItemPriceInCloud(
  slug: string,
  itemId: string,
  price: number
): Promise<void> {
  const path = `restaurants/${slug}/items/${itemId}`;
  const safePrice = Number.isFinite(price)
    ? Math.max(0, Math.min(LIMITS.maxPrice, Math.round(price * 100) / 100))
    : 0;
  try {
    await updateDoc(doc(db, 'restaurants', slug, 'items', itemId), {
      price: safePrice,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMenuItemInCloud(slug: string, itemId: string): Promise<void> {
  const path = `restaurants/${slug}/items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'restaurants', slug, 'items', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitCustomerFeedback(
  slug: string,
  rating: number,
  comment: string
): Promise<void> {
  const path = `restaurants/${slug}/feedback`;
  const safeRating = Math.max(1, Math.min(5, Math.round(rating)));
  try {
    await addDoc(collection(db, 'restaurants', slug, 'feedback'), {
      rating: safeRating,
      comment: clampStr(comment, LIMITS.feedbackCommentMax),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchRestaurantFeedback(slug: string): Promise<FeedbackEntry[]> {
  const path = `restaurants/${slug}/feedback`;
  try {
    const snap = await getDocs(
      query(collection(db, 'restaurants', slug, 'feedback'), orderBy('createdAt', 'desc'), limit(100))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.createdAt as Timestamp | undefined;
      return {
        id: d.id,
        rating: typeof data.rating === 'number' ? data.rating : 5,
        comment: typeof data.comment === 'string' ? data.comment : '',
        createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteRestaurantFeedback(slug: string, feedbackId: string): Promise<void> {
  const path = `restaurants/${slug}/feedback/${feedbackId}`;
  try {
    await deleteDoc(doc(db, 'restaurants', slug, 'feedback', feedbackId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
