import { Clock } from 'lucide-react';
import { getLocalizedItem } from '../data/menuData';
import type { LanguageCode, MenuItem } from '../types/menu';
import { MenuVisual } from './MenuVisual';
import { SteamOverlay } from './SteamOverlay';

interface MenuCardProps {
  item: MenuItem;
  language: LanguageCode;
  minUnit: string;
  onSelect: (item: MenuItem) => void;
  priority?: boolean;
}

export function MenuCard({ item, language, minUnit, onSelect, priority = false }: MenuCardProps) {
  const copy = getLocalizedItem(item, language);
  const formattedPrice = item.price.toFixed(2);

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className="group flex h-full w-full flex-col rounded-2xl border border-[#E5E2DC] bg-white p-2.5 text-start transition-[transform,border-color,background-color] duration-200 hover:border-[#D49A2A]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49A2A] active:scale-[0.985] dark:border-[#2A2A2A] dark:bg-[#161616] dark:hover:border-[#D49A2A]/60"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-[12px]">
        <MenuVisual
          imageUrl={item.imageUrl}
          imgClassName={item.imgClassName}
          title={copy.title}
          priority={priority}
        />
        <SteamOverlay active={item.isHotDrink} intensity="card" />
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <h3 className="font-display line-clamp-1 text-[14.5px] font-bold leading-snug tracking-[-0.01em] text-[#141414] dark:text-white sm:text-[15.5px]">
          {copy.title}
        </h3>

        <p className="mt-1 line-clamp-1 text-[12px] leading-relaxed text-[#6B6760] dark:text-[#9CA3AF]">
          {copy.shortDesc}
        </p>

        <div className="mt-auto pt-2.5">
          <div className="flex items-center gap-1 text-[11.5px] text-[#7A746C] dark:text-[#B5B0A6]">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#D49A2A]" strokeWidth={2} aria-hidden="true" />
            <span className="tabular-nums">
              ~{item.prepMinutes} {minUnit}
            </span>
          </div>

          <div className="mt-1 flex items-baseline gap-1">
            <span className="font-display tabular-nums text-[16px] font-extrabold leading-none text-[#B87D14] dark:text-[#E0A82E] sm:text-[17px]">
              {formattedPrice}
            </span>
            <span className="text-[11px] font-semibold tracking-wide text-[#2A2A2A] dark:text-white/90">
              ETB
            </span>
          </div>
        </div>
      </div>
    </button>
  );
}
