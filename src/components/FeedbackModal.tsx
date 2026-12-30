import { useEffect, useState } from 'react';
import { CheckCircle2, Star, X } from 'lucide-react';
import type { UIStrings } from '../types/menu';

interface FeedbackModalProps {
  isOpen: boolean;
  ui: UIStrings;
  restaurantName?: string;
  storageKey?: string;
  onSubmitFeedback?: (rating: number, comment: string) => Promise<void>;
  onClose: () => void;
}

interface StoredFeedback {
  rating: number;
  comment: string;
  createdAt: string;
}

export function FeedbackModal({
  isOpen,
  ui,
  restaurantName,
  storageKey = 'rio-coffee-feedback',
  onSubmitFeedback,
  onClose,
}: FeedbackModalProps) {
  const [rating, setRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  useEffect(() => {
    if (!isOpen) {
      const timer = setTimeout(() => {
        setSubmitted(false);
        setComment('');
        setRating(5);
        setHoveredRating(null);
        setErrorMsg(null);
        setSubmitting(false);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const activeStars = hoveredRating ?? rating;
  const displayName = restaurantName || ui.restaurantName;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      if (onSubmitFeedback) {
        await onSubmitFeedback(rating, comment.trim());
      } else {
        const entry: StoredFeedback = {
          rating,
          comment: comment.trim(),
          createdAt: new Date().toISOString(),
        };
        try {
          const existingRaw = localStorage.getItem(storageKey);
          const existing: StoredFeedback[] = existingRaw ? JSON.parse(existingRaw) : [];
          existing.unshift(entry);
          localStorage.setItem(storageKey, JSON.stringify(existing.slice(0, 20)));
        } catch {
          // Ignore storage quota errors gracefully
        }
      }
      setSubmitted(true);
    } catch {
      setErrorMsg(ui.feedbackError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
    >
      <button
        type="button"
        aria-label={ui.close}
        onClick={onClose}
        className="animate-fade-in fixed inset-0 h-full w-full cursor-default bg-black/70 backdrop-blur-sm"
      />

      <div className="animate-modal-pop relative z-10 w-full max-w-md rounded-[24px] border border-[#E5E2DC] bg-white p-6 shadow-2xl dark:border-[#2A2A2A] dark:bg-[#161616]">
        <button
          type="button"
          onClick={onClose}
          aria-label={ui.close}
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E2DC] bg-[#F5F3EE] text-[#4B4740] transition-colors hover:border-[#D49A2A]/60 hover:text-[#141414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49A2A] dark:border-[#2E2E2E] dark:bg-[#1F1F1F] dark:text-[#A1A1AA] dark:hover:text-white rtl:left-4 rtl:right-auto"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        {submitted ? (
          <div className="py-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#D49A2A]/15 text-[#B87D14] dark:text-[#E0A82E]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2
              id="feedback-modal-title"
              className="font-display mt-4 text-xl font-bold text-[#141414] dark:text-white"
            >
              {ui.feedbackThanksTitle}
            </h2>
            <p className="mx-auto mt-2 max-w-[30ch] text-sm leading-relaxed text-[#6B6760] dark:text-[#9CA3AF]">
              {ui.feedbackThanksBody}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 h-12 w-full rounded-xl bg-[#D49A2A] font-display text-sm font-bold text-[#0D0D0D] transition-colors hover:bg-[#E0A82E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49A2A] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#161616]"
            >
              {ui.done}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="pr-10 rtl:pl-10 rtl:pr-0">
              <h2
                id="feedback-modal-title"
                className="font-display text-xl font-bold tracking-[-0.015em] text-[#141414] dark:text-white"
              >
                {ui.feedbackTitle}
              </h2>
              <p className="mt-1 text-sm text-[#6B6760] dark:text-[#9CA3AF]">
                {restaurantName ? ui.feedbackSubtitleFor.replace('{name}', displayName) : ui.feedbackSubtitle}
              </p>
            </div>

            {errorMsg && (
              <p className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300">
                {errorMsg}
              </p>
            )}

            <div className="mt-6">
              <span className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]">
                {ui.ratingLabel}
              </span>
              <div
                className="mt-2.5 flex items-center justify-between gap-1 rounded-2xl border border-[#EAE6DF] bg-[#F7F5F1] px-2 py-2 dark:border-[#262626] dark:bg-[#111111]"
                onMouseLeave={() => setHoveredRating(null)}
              >
                {[1, 2, 3, 4, 5].map((value) => {
                  const filled = value <= activeStars;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      onMouseEnter={() => setHoveredRating(value)}
                      aria-label={`${value} / 5`}
                      className="flex h-11 w-11 flex-1 items-center justify-center rounded-xl transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49A2A]"
                    >
                      <Star
                        className={`h-7 w-7 transition-colors ${
                          filled
                            ? 'fill-[#E0A82E] text-[#E0A82E]'
                            : 'fill-transparent text-[#B8B2A8] dark:text-[#404040]'
                        }`}
                        strokeWidth={1.75}
                      />
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-center text-xs font-medium text-[#B87D14] dark:text-[#E0A82E]">
                {ui.ratingWords[activeStars - 1]}
              </p>
            </div>

            <div className="mt-4">
              <label
                htmlFor="feedback-comment"
                className="block text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]"
              >
                {ui.commentLabel}
              </label>
              <textarea
                id="feedback-comment"
                rows={3}
                maxLength={500}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder={ui.commentPlaceholder}
                className="mt-2 w-full resize-none rounded-xl border border-[#E5E2DC] bg-[#F7F5F1] px-3.5 py-3 text-sm text-[#141414] placeholder:text-[#8A857C] focus:border-[#D49A2A] focus:outline-none focus:ring-2 focus:ring-[#D49A2A]/25 dark:border-[#2A2A2A] dark:bg-[#111111] dark:text-white dark:placeholder:text-[#6F6F76]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 h-12 w-full rounded-xl bg-[#D49A2A] font-display text-sm font-bold text-[#0D0D0D] transition-colors hover:bg-[#E0A82E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49A2A] focus-visible:ring-offset-2 active:scale-[0.99] disabled:opacity-60 dark:focus-visible:ring-offset-[#161616]"
            >
              {submitting ? ui.sending : ui.submitFeedback}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
