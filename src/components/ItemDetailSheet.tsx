import { useEffect, useRef, useState } from 'react';
import { Clock, X } from 'lucide-react';
import { getLocalizedItem } from '../data/menuData';
import type { LanguageCode, MenuItem, UIStrings } from '../types/menu';
import { MenuVisual } from './MenuVisual';
import { SteamOverlay } from './SteamOverlay';

interface ItemDetailSheetProps {
  item: MenuItem | null;
  language: LanguageCode;
  ui: UIStrings;
  onClose: () => void;
}

export function ItemDetailSheet({ item, language, ui, onClose }: ItemDetailSheetProps) {
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startYRef = useRef<number | null>(null);

  useEffect(() => {
    if (!item) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [item, onClose]);

  useEffect(() => {
    setDragOffset(0);
    setIsDragging(false);
  }, [item]);

  if (!item) return null;

  const copy = getLocalizedItem(item, language);
  const formattedPrice = item.price.toFixed(2);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    startYRef.current = event.clientY;
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (startYRef.current === null) return;
    const delta = event.clientY - startYRef.current;
    setDragOffset(delta > 0 ? delta : delta * 0.15);
  };

  const handlePointerUp = () => {
    if (dragOffset > 90) {
      onClose();
    } else {
      setDragOffset(0);
    }
    startYRef.current = null;
    setIsDragging(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center pt-28 sm:items-center sm:p-6 sm:pt-28"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-detail-title"
    >
      <button
        type="button"
        aria-label={ui.close}
        onClick={onClose}
        className="animate-fade-in fixed inset-0 h-full w-full cursor-default bg-black/70 backdrop-blur-sm"
      />

      <div
        style={{
          transform: dragOffset ? `translateY(${dragOffset}px)` : undefined,
          transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="animate-sheet-in relative z-10 w-full max-w-md rounded-t-[28px] border border-[#E5E2DC] bg-white px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-0 shadow-2xl dark:border-[#2A2A2A] dark:bg-[#161616] sm:rounded-[28px] sm:pb-8"
      >
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative flex cursor-grab flex-col items-center touch-none active:cursor-grabbing"
        >
          <div className="relative -mt-[92px] h-44 w-44 overflow-hidden rounded-[22px] border-4 border-white bg-[#141414] shadow-[0_20px_45px_rgba(0,0,0,0.45)] dark:border-[#161616] sm:-mt-[100px] sm:h-48 sm:w-48">
            <MenuVisual
              imageUrl={item.imageUrl}
              imgClassName={item.imgClassName}
              title={copy.title}
              priority
            />
            <SteamOverlay active={item.isHotDrink} intensity="sheet" />
          </div>

          <div
            aria-hidden="true"
            className="mt-4 h-1 w-10 rounded-full bg-[#D8D3CA] dark:bg-[#3A3A3A]"
          />
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={ui.close}
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E2DC] bg-[#F5F3EE] text-[#4B4740] transition-colors hover:border-[#D49A2A]/60 hover:text-[#141414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49A2A] dark:border-[#2E2E2E] dark:bg-[#1F1F1F] dark:text-[#A1A1AA] dark:hover:text-white rtl:left-4 rtl:right-auto"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        <div className="mt-5 text-center">
          <h2
            id="item-detail-title"
            className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[#141414] dark:text-white"
            style={{ textWrap: 'balance' }}
          >
            {copy.title}
          </h2>

          <div className="mt-2 inline-flex items-center gap-2 text-[13px] font-medium text-[#7A746C] dark:text-[#B5B0A6]">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-[#D49A2A]" strokeWidth={2} aria-hidden="true" />
              <span className="tabular-nums">
                ~{item.prepMinutes} {ui.minUnit}
              </span>
            </span>
            {item.isFasting && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#2E7D41] dark:text-[#66C27C]">{ui.fastingFilter}</span>
              </>
            )}
          </div>

          <p className="mx-auto mt-4 max-w-[36ch] text-[14.5px] leading-relaxed text-[#5E5A53] dark:text-[#A3A3A3]">
            {copy.fullDesc}
          </p>

          <div className="mt-6 flex items-baseline justify-center gap-1.5 border-t border-[#ECE9E2] pt-5 dark:border-[#262626]">
            <span className="font-display tabular-nums text-[32px] font-extrabold leading-none tracking-[-0.02em] text-[#B87D14] dark:text-[#E0A82E]">
              {formattedPrice}
            </span>
            <span className="text-[14px] font-bold tracking-wider text-[#262626] dark:text-white/90">
              ETB
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
