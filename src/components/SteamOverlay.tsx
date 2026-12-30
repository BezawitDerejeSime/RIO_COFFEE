import type { CSSProperties } from 'react';

interface SteamOverlayProps {
  /** Steam is rendered strictly for hot coffees and hot drinks only. */
  active: boolean;
  intensity?: 'card' | 'sheet' | 'hero';
}

function vaporStyle(duration: string, delay: string): CSSProperties {
  return {
    ['--steam-duration' as string]: duration,
    ['--steam-delay' as string]: delay,
  };
}

/**
 * Subtle, photographic Gaussian-blurred rising vapor strictly for hot coffees & hot drinks.
 * Masked smoothly top & bottom so vapor emerges organically and vanishes naturally.
 */
export function SteamOverlay({ active, intensity = 'card' }: SteamOverlayProps) {
  if (!active) return null;

  if (intensity === 'hero') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-screen"
      >
        {/* Aligned above the matte black espresso cup on the right side of the hero photo */}
        <div className="vapor-mask absolute left-[70%] top-[36%] h-36 w-32 -translate-x-1/2 -translate-y-1/2">
          <div
            className="vapor-a absolute bottom-0 left-[22%] h-24 w-9 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,248,238,0.42)_0%,rgba(255,244,228,0.14)_50%,transparent_78%)] opacity-0 blur-[7px]"
            style={vaporStyle('7.8s', '-0.8s')}
          />
          <div
            className="vapor-b absolute bottom-0 left-[42%] h-28 w-10 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,248,238,0.36)_0%,rgba(255,244,228,0.12)_52%,transparent_78%)] opacity-0 blur-[8px]"
            style={vaporStyle('8.9s', '-3.2s')}
          />
          <svg
            viewBox="0 0 40 90"
            className="vapor-c absolute bottom-0 left-[36%] h-24 w-8 opacity-0 blur-[2.8px]"
            style={vaporStyle('7.1s', '-1.9s')}
          >
            <path
              d="M20 88 C10 68, 30 48, 18 26 C12 16, 22 8, 20 2"
              fill="none"
              stroke="rgba(255,248,238,0.38)"
              strokeWidth="3.8"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    );
  }

  const isSheet = intensity === 'sheet';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-screen"
    >
      <div
        className={`vapor-mask absolute inset-x-0 ${
          isSheet ? 'bottom-[34%] h-[54%]' : 'bottom-[35%] h-[52%]'
        }`}
      >
        <div
          className="vapor-c absolute bottom-0 left-[32%] h-[88%] w-[36%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,248,238,0.32)_0%,rgba(255,242,222,0.1)_50%,transparent_78%)] opacity-0 blur-[7px]"
          style={vaporStyle('9.2s', '-4.1s')}
        />
        <div
          className="vapor-a absolute bottom-0 left-[28%] h-[82%] w-[24%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,250,242,0.4)_0%,rgba(255,244,228,0.14)_52%,transparent_78%)] opacity-0 blur-[5px]"
          style={vaporStyle('7.2s', '-1.2s')}
        />
        <div
          className="vapor-b absolute bottom-0 left-[46%] h-[84%] w-[24%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,250,242,0.34)_0%,rgba(255,244,228,0.11)_52%,transparent_78%)] opacity-0 blur-[6px]"
          style={vaporStyle('8.3s', '-3.7s')}
        />
        <svg
          viewBox="0 0 40 90"
          className="vapor-a absolute bottom-0 left-[33%] h-[84%] w-[18%] opacity-0 blur-[2.2px]"
          style={vaporStyle('6.8s', '-0.4s')}
        >
          <path
            d="M20 88 C10 66, 29 46, 17 24 C12 14, 23 8, 21 2"
            fill="none"
            stroke="rgba(255,250,242,0.4)"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
        </svg>
        <svg
          viewBox="0 0 40 90"
          className="vapor-b absolute bottom-0 left-[48%] h-[80%] w-[16%] opacity-0 blur-[2.4px]"
          style={vaporStyle('7.9s', '-2.9s')}
        >
          <path
            d="M20 88 C30 68, 12 46, 23 24 C28 14, 18 8, 20 2"
            fill="none"
            stroke="rgba(255,246,232,0.32)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}
