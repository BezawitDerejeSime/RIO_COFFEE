export type LanguageCode = 'am' | 'om' | 'ti' | 'en' | 'ar' | 'zh';

export interface MenuCategory {
  id: string;
  label: string;
  sortOrder?: number;
  translations?: Partial<Record<LanguageCode, string>>;
}

export interface LocalizedText {
  title: string;
  shortDesc: string;
  fullDesc: string;
}

export interface MenuItem {
  id: string;
  category: string;
  price: number;
  prepMinutes: number;
  /** Strictly true ONLY for hot coffees & hot drinks. Always false for foods and cold drinks. */
  isHotDrink: boolean;
  isFasting?: boolean;
  imageUrl: string;
  imgClassName?: string;
  sortOrder?: number;
  title: string;
  shortDesc: string;
  fullDesc: string;
  translations?: Partial<Record<LanguageCode, LocalizedText>>;
}

export interface Restaurant {
  slug: string;
  name: string;
  tagline: string;
  location: string;
  phone: string;
  hours: string;
  heroImageUrl: string;
  heroSteam: boolean;
  accentColor: string;
  ownerId: string;
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FeedbackEntry {
  id: string;
  rating: number;
  comment: string;
  createdAtMs: number;
}

export type TenantTemplateId = 'blank' | 'coffee_house' | 'burger_grill';

export type AppRoute =
  | { view: 'menu'; slug: string; isRootDefault: boolean }
  | { view: 'admin'; slug: string | null };

export interface LanguageOption {
  code: LanguageCode;
  nativeLabel: string;
  englishName: string;
  flagCode: 'ET' | 'GB' | 'SA' | 'CN';
  dir: 'ltr' | 'rtl';
}

export interface PhotoPreset {
  id: string;
  label: string;
  url: string;
}

export interface UIStrings {
  restaurantName: string;
  tagline: string;
  location: string;
  feedback: string;
  searchPlaceholder: string;
  minUnit: string;
  noResultsTitle: string;
  noResultsSubtitle: string;
  clearSearch: string;
  close: string;
  feedbackTitle: string;
  feedbackSubtitle: string;
  ratingLabel: string;
  commentLabel: string;
  commentPlaceholder: string;
  submitFeedback: string;
  feedbackThanksTitle: string;
  feedbackThanksBody: string;
  done: string;
  toggleThemeLight: string;
  toggleThemeDark: string;
  selectLanguage: string;
  footerHours: string;
  allCategory: string;
  ratingWords: [string, string, string, string, string];
  prepTimeLabel: string;
  fastingFilter: string;
  backToTop: string;
  itemsUnit: string;
  manageMenu: string;
  qrCodeLabel: string;
  dashboard: string;
  menuComingSoon: string;
  menuComingSoonDesc: string;
  openDashboard: string;
  qrSubtitle: string;
  scanToOpen: string;
  targetUrl: string;
  copyLink: string;
  copied: string;
  openLink: string;
  downloadPng: string;
  downloadSvg: string;
  publishedUrlTab: string;
  currentHostTab: string;
  customDomainTab: string;
  sending: string;
  feedbackError: string;
  feedbackSubtitleFor: string;
  resetLabel: string;
  generatingQr: string;
  preparingQr: string;
  invalidQrUrl: string;
  devUrlWarning: string;
  menuCategoriesAria: string;
}
