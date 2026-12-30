import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ACCENT_PRESETS, HERO_PRESETS, TENANT_TEMPLATES } from '../data/templates';
import { isValidSlug, LIMITS, normalizeSlug } from '../lib/validation';
import type { Restaurant, TenantTemplateId } from '../types/menu';

interface CreateRestaurantModalProps {
  isOpen: boolean;
  existingSlugs: string[];
  onClose: () => void;
  onCreate: (
    data: Omit<Restaurant, 'ownerId' | 'createdAt' | 'updatedAt'>,
    templateId: TenantTemplateId
  ) => Promise<void>;
}

export function CreateRestaurantModal({
  isOpen,
  existingSlugs,
  onClose,
  onCreate,
}: CreateRestaurantModalProps) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [tagline, setTagline] = useState('');
  const [location, setLocation] = useState('Addis Ababa, Ethiopia');
  const [phone, setPhone] = useState('+251 91 ');
  const [hours, setHours] = useState('Open daily · 08:00 – 22:00');
  const [accentColor, setAccentColor] = useState('#D49A2A');
  const [templateId, setTemplateId] = useState<TenantTemplateId>('burger_grill');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setName('');
      setSlug('');
      setSlugTouched(false);
      setTagline('');
      setLocation('Addis Ababa, Ethiopia');
      setPhone('+251 91 ');
      setHours('Open daily · 08:00 – 22:00');
      setAccentColor('#D49A2A');
      setTemplateId('burger_grill');
      setIsPublished(true);
      setError(null);
      setSaving(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched) {
      setSlug(normalizeSlug(value));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanSlug = normalizeSlug(slug);

    if (!cleanName) {
      setError('Enter a restaurant name.');
      return;
    }
    if (!isValidSlug(cleanSlug)) {
      setError('Slug must be 2–63 lowercase letters, numbers, or hyphens (not a reserved route).');
      return;
    }
    if (existingSlugs.includes(cleanSlug)) {
      setError(`"/${cleanSlug}" is already in your dashboard. Pick another slug.`);
      return;
    }

    const defaultHero =
      templateId === 'coffee_house' ? HERO_PRESETS[0] : HERO_PRESETS[1];

    setSaving(true);
    setError(null);
    try {
      await onCreate(
        {
          slug: cleanSlug,
          name: cleanName.slice(0, LIMITS.restaurantNameMax),
          tagline: tagline.trim().slice(0, LIMITS.taglineMax),
          location: location.trim().slice(0, LIMITS.locationMax),
          phone: phone.trim().slice(0, LIMITS.phoneMax),
          hours: hours.trim().slice(0, LIMITS.hoursMax),
          heroImageUrl: defaultHero.url,
          heroSteam: defaultHero.hasSteam,
          accentColor,
          isPublished,
        },
        templateId
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create restaurant.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-restaurant-title"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="animate-fade-in fixed inset-0 h-full w-full cursor-default bg-black/75 backdrop-blur-sm"
      />

      <form
        onSubmit={handleSubmit}
        className="animate-sheet-in relative z-10 flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[24px] border border-[#E5E2DC] bg-white shadow-2xl dark:border-[#2A2A2A] dark:bg-[#141414] sm:rounded-[24px]"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[#E5E2DC] px-5 py-4 dark:border-[#262626]">
          <div>
            <h2
              id="create-restaurant-title"
              className="font-display text-lg font-bold text-[#141414] dark:text-white"
            >
              Add New Restaurant
            </h2>
            <p className="mt-0.5 text-xs text-[#6B6760] dark:text-[#9CA3AF]">
              Each restaurant gets its own live URL slug and QR code.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E2DC] bg-[#F5F3EE] text-[#4B4740] dark:border-[#2E2E2E] dark:bg-[#1F1F1F] dark:text-[#A1A1AA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
              Restaurant name *
            </label>
            <input
              type="text"
              required
              maxLength={LIMITS.restaurantNameMax}
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Rio Coffee Bole"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3.5 text-sm text-[#141414] focus:border-[#D49A2A] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
              URL slug *
            </label>
            <div className="mt-1.5 flex h-11 overflow-hidden rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] focus-within:border-[#D49A2A] dark:border-[#2E2E2E] dark:bg-[#1A1A1A]">
              <span className="flex items-center border-r border-[#DFDBD3] bg-[#ECE9E2] px-3 text-xs font-semibold text-[#6B6760] dark:border-[#2E2E2E] dark:bg-[#111111] dark:text-[#9CA3AF]">
                /
              </span>
              <input
                type="text"
                required
                dir="ltr"
                maxLength={LIMITS.slugMax}
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(normalizeSlug(e.target.value));
                }}
                placeholder="rio-coffee-bole"
                className="min-w-0 flex-1 bg-transparent px-3 text-sm font-medium text-[#141414] focus:outline-none dark:text-white"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#6B6760] dark:text-[#9CA3AF]">
              Guests will open your menu at <span className="font-semibold">/{slug || 'your-slug'}</span>
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                Tagline
              </label>
              <input
                type="text"
                maxLength={LIMITS.taglineMax}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Flame-grilled perfection"
                className="mt-1.5 h-10 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3 text-sm text-[#141414] focus:border-[#D49A2A] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                Phone
              </label>
              <input
                type="text"
                maxLength={LIMITS.phoneMax}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+251 91 123 4567"
                className="mt-1.5 h-10 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3 text-sm text-[#141414] focus:border-[#D49A2A] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                Location
              </label>
              <input
                type="text"
                maxLength={LIMITS.locationMax}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Bole, Addis Ababa"
                className="mt-1.5 h-10 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3 text-sm text-[#141414] focus:border-[#D49A2A] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                Opening hours
              </label>
              <input
                type="text"
                maxLength={LIMITS.hoursMax}
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                placeholder="Open daily · 08:00 – 22:00"
                className="mt-1.5 h-10 w-full rounded-xl border border-[#DFDBD3] bg-[#F7F5F1] px-3 text-sm text-[#141414] focus:border-[#D49A2A] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
              Starter menu template
            </span>
            <div className="mt-2 grid grid-cols-1 gap-2">
              {TENANT_TEMPLATES.map((tpl) => {
                const active = templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplateId(tpl.id)}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      active
                        ? 'border-[#D49A2A] bg-[#D49A2A]/12'
                        : 'border-[#DFDBD3] bg-[#FAF9F7] hover:border-[#D49A2A]/50 dark:border-[#262626] dark:bg-[#1A1A1A]'
                    }`}
                  >
                    <p className="text-sm font-bold text-[#141414] dark:text-white">{tpl.label}</p>
                    <p className="mt-0.5 text-xs text-[#6B6760] dark:text-[#9CA3AF]">
                      {tpl.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                Accent color
              </span>
              <div className="mt-2 flex items-center gap-2">
                {ACCENT_PRESETS.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    title={preset.label}
                    onClick={() => setAccentColor(preset.hex)}
                    className={`h-7 w-7 rounded-full border-2 transition-transform ${
                      accentColor === preset.hex ? 'scale-110 border-white ring-2 ring-[#D49A2A]' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsPublished((p) => !p)}
              aria-pressed={isPublished}
              className={`mt-4 h-9 rounded-full border px-3.5 text-xs font-bold transition-colors ${
                isPublished
                  ? 'border-[#2E7D41] bg-[#2E7D41]/14 text-[#2E7D41] dark:text-[#66C27C]'
                  : 'border-[#DFDBD3] bg-[#F5F3EE] text-[#6B6760] dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-[#9CA3AF]'
              }`}
            >
              {isPublished ? 'Published (live)' : 'Draft (hidden)'}
            </button>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-[#E5E2DC] bg-[#FAF9F7] px-5 py-3.5 dark:border-[#262626] dark:bg-[#111111]">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-[#DFDBD3] px-4 text-sm font-semibold text-[#4B4740] dark:border-[#2E2E2E] dark:text-[#CFCBC4]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-10 rounded-xl bg-[#D49A2A] px-5 font-display text-sm font-bold text-[#0D0D0D] transition-colors hover:bg-[#E0A82E] disabled:opacity-60"
          >
            {saving ? 'Creating...' : 'Create Restaurant'}
          </button>
        </div>
      </form>
    </div>
  );
}
