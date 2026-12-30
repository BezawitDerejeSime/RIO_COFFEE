import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { UIStrings } from '../types/menu';
import { QrCodeCard } from './QrCodeCard';

interface QrCodeModalProps {
  isOpen: boolean;
  ui: UIStrings;
  restaurantName: string;
  slug: string;
  accentColor?: string;
  onClose: () => void;
}

export function QrCodeModal({
  isOpen,
  ui,
  restaurantName,
  slug,
  accentColor = '#D49A2A',
  onClose,
}: QrCodeModalProps) {
  useEffect(() => {
    if (!isOpen) return;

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
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <button
        type="button"
        aria-label={ui.close}
        onClick={onClose}
        className="animate-fade-in fixed inset-0 h-full w-full cursor-default bg-black/70 backdrop-blur-sm"
      />

      <div className="animate-modal-pop relative z-10 w-full max-w-sm rounded-[24px] border border-[#E5E2DC] bg-white p-6 shadow-2xl dark:border-[#2A2A2A] dark:bg-[#161616]">
        <button
          type="button"
          onClick={onClose}
          aria-label={ui.close}
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E2DC] bg-[#F5F3EE] text-[#4B4740] transition-colors hover:border-[#D49A2A]/60 hover:text-[#141414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49A2A] dark:border-[#2E2E2E] dark:bg-[#1F1F1F] dark:text-[#A1A1AA] dark:hover:text-white rtl:left-4 rtl:right-auto"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        <div className="mb-4 pr-10 rtl:pl-10 rtl:pr-0">
          <h2
            id="qr-modal-title"
            className="font-display text-lg font-bold tracking-[-0.015em] text-[#141414] dark:text-white"
          >
            {restaurantName} · {ui.qrCodeLabel}
          </h2>
          <p className="mt-0.5 text-xs text-[#6B6760] dark:text-[#9CA3AF]">
            {ui.qrSubtitle}
          </p>
        </div>

        <QrCodeCard
          restaurantName={restaurantName}
          slug={slug}
          accentColor={accentColor}
          compact
          ui={ui}
        />
      </div>
    </div>
  );
}
