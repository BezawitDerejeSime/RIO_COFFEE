import type { LanguageOption } from '../types/menu';

export function RioCoffeeLogo() {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 38 38"
        className="h-9 w-9 shrink-0"
        aria-hidden="true"
      >
        <rect
          width="38"
          height="38"
          rx="10"
          fill="#D49A2A"
          fillOpacity="0.16"
          stroke="#D49A2A"
          strokeOpacity="0.7"
          strokeWidth="1.25"
        />
        {/* Gentle origin aroma line */}
        <path
          d="M15.5 13c0-1.9 1.6-2.4 1.6-4.2M21 13c0-1.9 1.6-2.4 1.6-4.2"
          stroke="#E0A82E"
          strokeWidth="1.5"
          strokeLinecap="round"
          fill="none"
        />
        {/* Cup silhouette */}
        <path
          d="M10.5 16h14v5.5a5.8 5.8 0 0 1-5.8 5.8h-2.4a5.8 5.8 0 0 1-5.8-5.8V16z"
          fill="#E0A82E"
        />
        <path
          d="M24.5 17.5h2.2a2.6 2.6 0 0 1 0 5.2h-2.2"
          stroke="#E0A82E"
          strokeWidth="1.7"
          fill="none"
        />
        <line
          x1="9.5"
          y1="29.5"
          x2="26"
          y2="29.5"
          stroke="#F5F5F5"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
      <div className="flex flex-col leading-none">
        <span className="font-display text-[13px] font-extrabold tracking-[0.22em] text-[#E0A82E]">
          RIO
        </span>
        <span className="mt-0.5 font-display text-[9.5px] font-semibold tracking-[0.18em] text-white/90">
          COFFEE
        </span>
      </div>
    </div>
  );
}

export function FlagIcon({ code }: { code: LanguageOption['flagCode'] }) {
  if (code === 'ET') {
    return (
      <svg viewBox="0 0 24 16" className="h-3.5 w-5 shrink-0 rounded-[2px] shadow-xs" aria-hidden="true">
        <rect width="24" height="5.34" y="0" fill="#078930" />
        <rect width="24" height="5.34" y="5.33" fill="#FCDD09" />
        <rect width="24" height="5.34" y="10.66" fill="#DA121A" />
        <circle cx="12" cy="8" r="3.4" fill="#0F47AF" />
        <path
          d="M12 5.6l.55 1.7h1.75l-1.42 1.03.54 1.67L12 8.95 10.58 10l.54-1.67L9.7 7.3h1.75z"
          fill="#FCDD09"
        />
      </svg>
    );
  }

  if (code === 'GB') {
    return (
      <svg viewBox="0 0 24 16" className="h-3.5 w-5 shrink-0 rounded-[2px] shadow-xs" aria-hidden="true">
        <rect width="24" height="16" fill="#012169" />
        <path d="M0 0l24 16M24 0L0 16" stroke="#FFFFFF" strokeWidth="3.2" />
        <path d="M0 0l24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.4" />
        <path d="M12 0v16M0 8h24" stroke="#FFFFFF" strokeWidth="4.6" />
        <path d="M12 0v16M0 8h24" stroke="#C8102E" strokeWidth="2.6" />
      </svg>
    );
  }

  if (code === 'SA') {
    return (
      <svg viewBox="0 0 24 16" className="h-3.5 w-5 shrink-0 rounded-[2px] shadow-xs" aria-hidden="true">
        <rect width="24" height="16" fill="#165D31" />
        <line x1="6" y1="7" x2="18" y2="7" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="7" y1="10.8" x2="17" y2="10.8" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M16.5 9.8l1.2 1-1.2 1" fill="none" stroke="#FFFFFF" strokeWidth="1" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 16" className="h-3.5 w-5 shrink-0 rounded-[2px] shadow-xs" aria-hidden="true">
      <rect width="24" height="16" fill="#DE2910" />
      <polygon points="5,2.5 5.8,5 8.4,5 6.3,6.5 7.1,9 5,7.4 2.9,9 3.7,6.5 1.6,5 4.2,5" fill="#FFDE00" />
      <circle cx="10.2" cy="2.6" r="0.8" fill="#FFDE00" />
      <circle cx="11.6" cy="4.4" r="0.8" fill="#FFDE00" />
      <circle cx="11.6" cy="6.8" r="0.8" fill="#FFDE00" />
      <circle cx="10.2" cy="8.6" r="0.8" fill="#FFDE00" />
    </svg>
  );
}
