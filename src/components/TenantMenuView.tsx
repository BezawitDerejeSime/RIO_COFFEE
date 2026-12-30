import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  ChevronDown,
  LayoutDashboard,
  Leaf,
  MapPin,
  MessageSquare,
  Moon,
  Phone,
  QrCode,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { getLocalizedCategoryLabel, getLocalizedItem, LANGUAGES, UI_TRANSLATIONS } from '../data/menuData';
import type { LanguageCode, MenuCategory, MenuItem, Restaurant } from '../types/menu';
import { FlagIcon, RioCoffeeLogo } from './BrandMark';
import { FeedbackModal } from './FeedbackModal';
import { ItemDetailSheet } from './ItemDetailSheet';
import { MenuCard } from './MenuCard';
import { QrCodeModal } from './QrCodeModal';
import { SteamOverlay } from './SteamOverlay';

interface TenantMenuViewProps {
  restaurant: Restaurant;
  categories: MenuCategory[];
  items: MenuItem[];
  isDark: boolean;
  onToggleTheme: () => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  onOpenDashboard: () => void;
  onSubmitFeedback?: (rating: number, comment: string) => Promise<void>;
  isCloudBacked: boolean;
}

export function TenantMenuView({
  restaurant,
  categories,
  items,
  isDark,
  onToggleTheme,
  language,
  onChangeLanguage,
  onOpenDashboard,
  onSubmitFeedback,
  isCloudBacked,
}: TenantMenuViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [fastingOnly, setFastingOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [activeItem, setActiveItem] = useState<MenuItem | null>(null);
  const [heroError, setHeroError] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const langMenuRef = useRef<HTMLDivElement>(null);

  const ui = UI_TRANSLATIONS[language];
  const currentLangOption = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[3];
  const accent = restaurant.accentColor || '#D49A2A';
  const isRioDefault = restaurant.slug === 'rio-coffee';
  const phoneHref = `tel:${restaurant.phone.replace(/[^\d+]/g, '')}`;

  useEffect(() => {
    setHeroError(false);
  }, [restaurant.heroImageUrl]);

  useEffect(() => {
    setSelectedCategory('all');
    setFastingOnly(false);
    setSearchQuery('');
    setActiveItem(null);
  }, [restaurant.slug]);

  useEffect(() => {
    if (selectedCategory !== 'all' && !categories.some((c) => c.id === selectedCategory)) {
      setSelectedCategory('all');
    }
  }, [categories, selectedCategory]);

  useEffect(() => {
    const handleScroll = () => setShowBackToTop(window.scrollY > 480);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!isLangOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target as Node)) {
        setIsLangOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsLangOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLangOpen]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredSections = useMemo(() => {
    const activeCategories =
      selectedCategory === 'all'
        ? categories
        : categories.filter((c) => c.id === selectedCategory);

    return activeCategories
      .map((category) => {
        const categoryLabel = getLocalizedCategoryLabel(category, language);
        const sectionItems = items.filter((item) => {
          if (item.category !== category.id) return false;
          if (fastingOnly && !item.isFasting) return false;
          if (!normalizedQuery) return true;

          const activeText = getLocalizedItem(item, language);
          const haystack = [
            activeText.title,
            activeText.shortDesc,
            activeText.fullDesc,
            item.title,
            item.shortDesc,
            category.label,
            categoryLabel,
          ]
            .join(' ')
            .toLowerCase();

          return haystack.includes(normalizedQuery);
        });

        return { id: category.id, label: categoryLabel, items: sectionItems };
      })
      .filter((section) => section.items.length > 0);
  }, [categories, items, selectedCategory, fastingOnly, normalizedQuery, language]);

  const displayName = isRioDefault ? ui.restaurantName : restaurant.name;
  const displayTagline = isRioDefault ? ui.tagline : restaurant.tagline;
  const displayLocation = isRioDefault ? ui.location : restaurant.location;
  const displayHours = isRioDefault ? ui.footerHours : restaurant.hours;
  const monogram = restaurant.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="min-h-screen bg-[#F6F4F0] text-[#141414] transition-colors duration-200 dark:bg-[#0D0D0D] dark:text-[#F5F5F5]">
      {/* 1. Hero Banner Header */}
      <header className="relative h-[236px] w-full overflow-hidden sm:h-[272px] lg:h-[300px]">
        {!heroError && restaurant.heroImageUrl ? (
          <img
            src={restaurant.heroImageUrl}
            alt={restaurant.name}
            referrerPolicy="no-referrer"
            onError={() => setHeroError(true)}
            className="absolute inset-0 h-full w-full object-cover object-[50%_55%]"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse at top, ${accent}55 0%, #14110E 55%, #0D0D0D 100%)`,
            }}
          />
        )}

        {/* Realistic delicate rising vapor strictly when enabled for coffee hero */}
        <SteamOverlay active={Boolean(restaurant.heroSteam)} intensity="hero" />

        {/* Scrims fading seamlessly into page background */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/48 to-black/25 rtl:bg-gradient-to-l"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#F6F4F0] via-black/30 to-black/55 dark:from-[#0D0D0D] dark:via-black/25 dark:to-black/50"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#F6F4F0] to-transparent dark:from-[#0D0D0D]"
        />

        <div className="relative z-10 mx-auto flex h-full w-full max-w-6xl flex-col justify-between px-4 pb-6 pt-5 sm:px-6 lg:px-8">
          <div className="flex items-start">
            {isRioDefault ? (
              <RioCoffeeLogo />
            ) : (
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/45 px-3 py-1.5 backdrop-blur-sm">
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full font-display text-[11px] font-extrabold text-[#0D0D0D]"
                  style={{ backgroundColor: accent }}
                >
                  {monogram || 'M'}
                </span>
                <span className="font-display text-xs font-bold tracking-wider text-white">
                  {restaurant.name.toUpperCase()}
                </span>
              </div>
            )}
          </div>

          <div className="max-w-lg">
            <h1 className="font-display text-[32px] font-extrabold leading-tight tracking-[-0.025em] text-white drop-shadow-sm sm:text-[40px]">
              {displayName}
            </h1>
            {displayTagline && (
              <p className="mt-0.5 text-[13px] font-medium tracking-wide" style={{ color: accent }}>
                {displayTagline}
              </p>
            )}

            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13.5px] font-medium text-white/95">
              {restaurant.phone && (
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49A2A]"
                >
                  <Phone
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: accent }}
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span dir="ltr" className="tabular-nums">
                    {restaurant.phone}
                  </span>
                </a>
              )}

              {displayLocation && (
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-white/90">
                  <MapPin
                    className="h-3.5 w-3.5 shrink-0 text-[#EF4444]"
                    strokeWidth={2.3}
                    aria-hidden="true"
                  />
                  <span>{displayLocation}</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6 lg:px-8">
        {/* 2. Utility Bar */}
        <div className="relative z-30 mt-2 flex items-center justify-between gap-2.5">
          {/* Language Dropdown */}
          <div ref={langMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setIsLangOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={isLangOpen}
              aria-label={ui.selectLanguage}
              className="inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-[#DFDBD3] bg-white px-4 text-[13.5px] font-semibold text-[#141414] transition-colors hover:border-[#D49A2A]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49A2A] dark:border-[#2A2A2A] dark:bg-[#161616] dark:text-white dark:hover:border-[#D49A2A]/70"
            >
              <FlagIcon code={currentLangOption.flagCode} />
              <span>{currentLangOption.nativeLabel}</span>
              <ChevronDown
                className={`h-4 w-4 text-[#7A746C] transition-transform duration-150 dark:text-[#9CA3AF] ${
                  isLangOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {isLangOpen && (
              <div
                role="listbox"
                aria-label={ui.selectLanguage}
                className="animate-modal-pop absolute left-0 top-[calc(100%+8px)] z-40 w-52 overflow-hidden rounded-2xl border border-[#DFDBD3] bg-white p-1.5 shadow-[0_18px_42px_rgba(0,0,0,0.18)] dark:border-[#2A2A2A] dark:bg-[#161616] dark:shadow-[0_18px_42px_rgba(0,0,0,0.65)] rtl:left-auto rtl:right-0"
              >
                {LANGUAGES.map((option) => {
                  const isActive = option.code === language;
                  return (
                    <button
                      key={option.code}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => {
                        onChangeLanguage(option.code);
                        setIsLangOpen(false);
                      }}
                      className={`flex h-11 w-full items-center justify-between gap-2.5 rounded-xl px-3 text-start text-[13.5px] transition-colors ${
                        isActive
                          ? 'bg-[#D49A2A]/16 font-bold text-[#9A6608] dark:bg-[#D49A2A]/20 dark:text-[#E0A82E]'
                          : 'font-medium text-[#2A2A2A] hover:bg-[#F3F0EA] dark:text-[#E5E5E5] dark:hover:bg-[#222222]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 truncate">
                        <FlagIcon code={option.flagCode} />
                        <span className="truncate">{option.nativeLabel}</span>
                      </span>
                      {isActive && (
                        <Check className="h-4 w-4 shrink-0" style={{ color: accent }} aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right side: QR Code, Master Dashboard, Dark/Light toggle, Feedback */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setIsQrOpen(true)}
              aria-label={ui.qrCodeLabel}
              title={ui.qrCodeLabel}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DFDBD3] bg-white transition-colors hover:border-[#D49A2A]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49A2A] dark:border-[#2A2A2A] dark:bg-[#161616] dark:hover:border-[#D49A2A]/70"
            >
              <QrCode className="h-4.5 w-4.5" style={{ color: accent }} strokeWidth={2} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenDashboard}
              aria-label={ui.dashboard}
              title={ui.dashboard}
              className="inline-flex h-11 w-11 items-center justify-center gap-1.5 rounded-full border border-[#DFDBD3] bg-white text-[#4B4740] transition-colors hover:border-[#D49A2A]/70 hover:text-[#141414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49A2A] dark:border-[#2A2A2A] dark:bg-[#161616] dark:text-[#CFCBC4] dark:hover:border-[#D49A2A]/70 dark:hover:text-white sm:w-auto sm:px-3.5"
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span className="hidden text-[13px] font-semibold sm:inline">{ui.dashboard}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? ui.toggleThemeLight : ui.toggleThemeDark}
              title={isDark ? ui.toggleThemeLight : ui.toggleThemeDark}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DFDBD3] bg-white text-[#B87D14] transition-colors hover:border-[#D49A2A]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49A2A] dark:border-[#2A2A2A] dark:bg-[#161616] dark:text-[#E0A82E] dark:hover:border-[#D49A2A]/70"
            >
              {isDark ? (
                <Moon className="h-4.5 w-4.5 fill-[#E0A82E]/20" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Sun className="h-4.5 w-4.5" strokeWidth={2} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsFeedbackOpen(true)}
              aria-label={ui.feedback}
              title={ui.feedback}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#DFDBD3] bg-white text-[13.5px] font-semibold text-[#141414] transition-colors hover:border-[#D49A2A]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49A2A] dark:border-[#2A2A2A] dark:bg-[#161616] dark:text-white dark:hover:border-[#D49A2A]/70 sm:w-auto sm:px-4"
            >
              <MessageSquare
                className="h-4 w-4 shrink-0"
                style={{ color: accent }}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{ui.feedback}</span>
            </button>
          </div>
        </div>

        {/* 3. Search Bar */}
        <div className="mt-4">
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-4 h-4.5 w-4.5 text-[#8A857C] dark:text-[#7A7A82] rtl:left-auto rtl:right-4"
              strokeWidth={2}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={ui.searchPlaceholder}
              aria-label={ui.searchPlaceholder}
              className="h-12 w-full rounded-2xl border border-[#DFDBD3] bg-white pl-11 pr-11 text-[14.5px] text-[#141414] placeholder:text-[#8A857C] transition-colors focus:border-[#D49A2A] focus:outline-none focus:ring-2 focus:ring-[#D49A2A]/25 dark:border-[#2A2A2A] dark:bg-[#161616] dark:text-white dark:placeholder:text-[#7A7A82] [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={ui.clearSearch}
                className="absolute right-2 flex h-9 w-9 items-center justify-center rounded-full text-[#7A746C] transition-colors hover:bg-[#F3F0EA] hover:text-[#141414] dark:text-[#9CA3AF] dark:hover:bg-[#262626] dark:hover:text-white rtl:left-2 rtl:right-auto"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* 4. Sticky Horizontal Category Pills + Fasting Filter */}
        <div className="sticky top-0 z-20 -mx-4 mt-3 bg-[#F6F4F0]/92 px-4 py-2.5 backdrop-blur-md dark:bg-[#0D0D0D]/92 sm:mx-0 sm:px-0">
          <nav
            aria-label={ui.menuCategoriesAria}
            className="no-scrollbar flex items-center gap-2 overflow-x-auto"
          >
            <button
              type="button"
              onClick={() => setFastingOnly((prev) => !prev)}
              aria-pressed={fastingOnly}
              className={`inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E7D41] active:scale-[0.97] ${
                fastingOnly
                  ? 'border-[#2E7D41] bg-[#2E7D41] text-white'
                  : 'border-[#DFDBD3] bg-white text-[#2E7D41] hover:border-[#2E7D41]/60 dark:border-[#2A2A2A] dark:bg-[#161616] dark:text-[#66C27C] dark:hover:border-[#66C27C]/60'
              }`}
            >
              <Leaf className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
              <span>{ui.fastingFilter}</span>
            </button>

            <span aria-hidden="true" className="h-5 w-px shrink-0 bg-[#DFDBD3] dark:bg-[#2A2A2A]" />

            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              aria-pressed={selectedCategory === 'all'}
              style={
                selectedCategory === 'all'
                  ? { backgroundColor: accent, borderColor: accent }
                  : undefined
              }
              className={`h-10 shrink-0 whitespace-nowrap rounded-full border px-4 text-[13.5px] font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49A2A] active:scale-[0.97] ${
                selectedCategory === 'all'
                  ? 'text-[#0D0D0D]'
                  : 'border-[#DFDBD3] bg-white text-[#4B4740] hover:border-[#D49A2A]/60 hover:text-[#141414] dark:border-[#2A2A2A] dark:bg-[#161616] dark:text-[#CFCBC4] dark:hover:border-[#D49A2A]/60 dark:hover:text-white'
              }`}
            >
              {ui.allCategory}
            </button>

            {categories.map((category) => {
              const isActive = selectedCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setSelectedCategory(category.id)}
                  aria-pressed={isActive}
                  style={isActive ? { backgroundColor: accent, borderColor: accent } : undefined}
                  className={`h-10 shrink-0 whitespace-nowrap rounded-full border px-4 text-[13.5px] font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49A2A] active:scale-[0.97] ${
                    isActive
                      ? 'text-[#0D0D0D]'
                      : 'border-[#DFDBD3] bg-white text-[#4B4740] hover:border-[#D49A2A]/60 hover:text-[#141414] dark:border-[#2A2A2A] dark:bg-[#161616] dark:text-[#CFCBC4] dark:hover:border-[#D49A2A]/60 dark:hover:text-white'
                  }`}
                >
                  {getLocalizedCategoryLabel(category, language)}
                </button>
              );
            })}
          </nav>
        </div>

        {/* 5. Menu Sections & 2-Column Responsive Grid */}
        <div className="mt-5 space-y-10">
          {filteredSections.length > 0 ? (
            filteredSections.map((section, sectionIndex) => (
              <section key={section.id} aria-labelledby={`section-${section.id}`}>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="h-5 w-[3px] shrink-0 rounded-full"
                      style={{ backgroundColor: accent }}
                    />
                    <h2
                      id={`section-${section.id}`}
                      className="font-display text-[19px] font-bold tracking-[-0.015em] text-[#141414] dark:text-white sm:text-[21px]"
                    >
                      {section.label}
                    </h2>
                  </div>
                  <span className="tabular-nums text-[12px] font-medium text-[#7A746C] dark:text-[#7A7A82]">
                    {section.items.length} {ui.itemsUnit}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
                  {section.items.map((item, idx) => (
                    <MenuCard
                      key={item.id}
                      item={item}
                      language={language}
                      minUnit={ui.minUnit}
                      onSelect={setActiveItem}
                      priority={sectionIndex === 0 && idx < 4}
                    />
                  ))}
                </div>
              </section>
            ))
          ) : (
            <div className="rounded-2xl border border-[#E5E2DC] bg-white px-6 py-14 text-center dark:border-[#2A2A2A] dark:bg-[#161616]">
              <Search className="mx-auto h-9 w-9 opacity-80" style={{ color: accent }} aria-hidden="true" />
              <h2 className="font-display mt-3 text-lg font-bold text-[#141414] dark:text-white">
                {items.length === 0 ? ui.menuComingSoon : ui.noResultsTitle}
              </h2>
              <p className="mt-1 text-sm text-[#6B6760] dark:text-[#9CA3AF]">
                {items.length === 0
                  ? ui.menuComingSoonDesc
                  : ui.noResultsSubtitle}
              </p>
              {items.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                    setFastingOnly(false);
                  }}
                  className="mt-5 inline-flex h-11 items-center rounded-full px-5 text-sm font-bold text-[#0D0D0D] transition-opacity hover:opacity-90"
                  style={{ backgroundColor: accent }}
                >
                  {ui.clearSearch}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="mt-5 inline-flex h-11 items-center rounded-full px-5 text-sm font-bold text-[#0D0D0D] transition-opacity hover:opacity-90"
                  style={{ backgroundColor: accent }}
                >
                  {ui.openDashboard}
                </button>
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-[#E5E2DC] py-8 text-center text-[12.5px] text-[#7A746C] dark:border-[#1E1E1E] dark:text-[#737373]">
        <div className="mx-auto max-w-6xl px-4">
          <p className="font-medium text-[#4B4740] dark:text-[#A3A3A3]">
            {displayName}
            {displayTagline ? ` · ${displayTagline}` : ''}
          </p>
          <p className="mt-1 tabular-nums">
            {displayLocation}
            {displayHours ? ` · ${displayHours}` : ''}
          </p>
        </div>
      </footer>

      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={ui.backToTop}
          className="animate-fade-in fixed bottom-5 right-5 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-[#DFDBD3] bg-white/95 text-[#141414] shadow-lg backdrop-blur-sm transition-colors hover:border-[#D49A2A] dark:border-[#2E2E2E] dark:bg-[#1A1A1A]/95 dark:text-[#E0A82E] rtl:left-5 rtl:right-auto"
        >
          <ArrowUp className="h-4.5 w-4.5" strokeWidth={2.2} />
        </button>
      )}

      <ItemDetailSheet
        item={activeItem}
        language={language}
        ui={ui}
        onClose={() => setActiveItem(null)}
      />

      <FeedbackModal
        isOpen={isFeedbackOpen}
        ui={ui}
        restaurantName={displayName}
        storageKey={`feedback-${restaurant.slug}`}
        onSubmitFeedback={isCloudBacked ? onSubmitFeedback : undefined}
        onClose={() => setIsFeedbackOpen(false)}
      />

      <QrCodeModal
        isOpen={isQrOpen}
        ui={ui}
        restaurantName={restaurant.name}
        slug={restaurant.slug}
        accentColor={accent}
        onClose={() => setIsQrOpen(false)}
      />
    </div>
  );
}
