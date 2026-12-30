import { useEffect, useMemo, useState } from 'react';
import * as QRCodeLib from 'qrcode';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import { SHARED_APP_URL } from '../data/menuData';
import {
  buildTenantMenuUrl,
  DEFAULT_FLAGSHIP_SLUG,
  getSavedCustomBaseUrl,
  isPreviewOrLocalOrigin,
  saveCustomBaseUrl,
} from '../lib/routing';
import type { UIStrings } from '../types/menu';

interface QrCodeCardProps {
  restaurantName: string;
  slug: string;
  accentColor?: string;
  compact?: boolean;
  ui?: UIStrings;
}

type QrModule = {
  toDataURL: (text: string, opts: Record<string, unknown>) => Promise<string>;
  toString: (text: string, opts: Record<string, unknown>) => Promise<string>;
};

function getQrModule(): QrModule {
  const mod = QRCodeLib as unknown as QrModule & { default?: QrModule };
  if (typeof mod.toDataURL === 'function') return mod;
  if (mod.default && typeof mod.default.toDataURL === 'function') return mod.default;
  throw new Error('QR generator library failed to initialize.');
}

function isValidTargetUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function QrCodeCard({
  restaurantName,
  slug,
  accentColor = '#D49A2A',
  compact = false,
  ui,
}: QrCodeCardProps) {
  const invalidQrUrl =
    ui?.invalidQrUrl ?? 'Enter a valid URL starting with https:// or http://';
  const labels = {
    publishedUrlTab: ui?.publishedUrlTab ?? 'Published URL',
    currentHostTab: ui?.currentHostTab ?? 'Current Host',
    customDomainTab: ui?.customDomainTab ?? 'Custom Domain',
    generatingQr: ui?.generatingQr ?? 'Generating QR...',
    preparingQr: ui?.preparingQr ?? 'Preparing QR...',
    scanToOpen: ui?.scanToOpen ?? 'Scan to open menu',
    devUrlWarning:
      ui?.devUrlWarning ??
      'This preview link requires signing in on another phone. Open your published site to generate a public QR code, or paste your live link under Custom Domain.',
    targetUrl: ui?.targetUrl ?? 'Target URL',
    resetLabel: ui?.resetLabel ?? 'Reset',
    copied: ui?.copied ?? 'Copied',
    copyLink: ui?.copyLink ?? 'Copy link',
    openLink: ui?.openLink ?? 'Open link',
    downloadPng: ui?.downloadPng ?? 'Download PNG',
    downloadSvg: ui?.downloadSvg ?? 'Download SVG',
  };

  const currentOrigin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : SHARED_APP_URL;
  const isLiveHost = !isPreviewOrLocalOrigin(currentOrigin);

  const currentOriginUrl = useMemo(
    () => buildTenantMenuUrl(currentOrigin, slug),
    [currentOrigin, slug]
  );

  const initialCustomUrl = useMemo(() => {
    const saved = getSavedCustomBaseUrl();
    return saved ? buildTenantMenuUrl(saved, slug) : currentOriginUrl;
  }, [slug, currentOriginUrl]);

  const [mode, setMode] = useState<'current' | 'custom'>(() =>
    !isLiveHost && getSavedCustomBaseUrl() ? 'custom' : 'current'
  );
  const [customUrl, setCustomUrl] = useState(initialCustomUrl);
  const [pngDataUrl, setPngDataUrl] = useState<string>('');
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const activeUrl = mode === 'current' ? currentOriginUrl : customUrl.trim();
  const isPrivateUrl = isPreviewOrLocalOrigin(activeUrl);
  const displayRouteHint =
    slug === DEFAULT_FLAGSHIP_SLUG ? '/' : `/?menu=${slug}`;

  useEffect(() => {
    const saved = getSavedCustomBaseUrl();
    setCustomUrl(saved ? buildTenantMenuUrl(saved, slug) : currentOriginUrl);
  }, [slug, currentOriginUrl]);

  useEffect(() => {
    let cancelled = false;

    async function renderQr() {
      if (!activeUrl || !isValidTargetUrl(activeUrl)) {
        setPngDataUrl('');
        setSvgMarkup('');
        setQrError(invalidQrUrl);
        return;
      }

      setGenerating(true);
      setQrError(null);

      try {
        const qr = getQrModule();
        const [png, svg] = await Promise.all([
          qr.toDataURL(activeUrl, {
            width: 640,
            margin: 4,
            errorCorrectionLevel: 'M',
            color: { dark: '#0D0D0D', light: '#FFFFFF' },
          }),
          qr.toString(activeUrl, {
            type: 'svg',
            margin: 2,
            errorCorrectionLevel: 'M',
            color: { dark: '#0D0D0D', light: '#FFFFFF' },
          }),
        ]);

        if (!cancelled) {
          setPngDataUrl(png);
          setSvgMarkup(svg);
          setQrError(null);
        }
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : 'Unable to generate QR code for this link.';
          setQrError(message);
          setPngDataUrl('');
          setSvgMarkup('');
        }
      } finally {
        if (!cancelled) {
          setGenerating(false);
        }
      }
    }

    void renderQr();

    return () => {
      cancelled = true;
    };
  }, [activeUrl, invalidQrUrl]);

  const svgDataUri = useMemo(() => {
    if (!svgMarkup) return '';
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
  }, [svgMarkup]);

  const displaySrc = pngDataUrl || svgDataUri;

  const handleCopy = async () => {
    if (!activeUrl) return;
    try {
      await navigator.clipboard.writeText(activeUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback copy via temporary input
      const temp = document.createElement('textarea');
      temp.value = activeUrl;
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        setCopied(false);
      }
      document.body.removeChild(temp);
    }
  };

  const handleDownloadPng = () => {
    if (!pngDataUrl) return;
    const link = document.createElement('a');
    link.href = pngDataUrl;
    link.download = `${slug}-qr-menu.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slug}-qr-menu.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className={compact ? 'space-y-4' : 'space-y-5'}>
      {/* Mode selector */}
      <div className="flex items-center gap-1.5 rounded-xl border border-[#DFDBD3] bg-[#F5F3EE] p-1 dark:border-[#2A2A2A] dark:bg-[#111111]">
        {(
          [
            { id: 'current', label: labels.currentHostTab },
            { id: 'custom', label: labels.customDomainTab },
          ] as Array<{ id: 'current' | 'custom'; label: string }>
        ).map((tab) => {
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`h-8 flex-1 rounded-lg px-2 text-[11.5px] font-semibold transition-colors ${
                active
                  ? 'bg-white text-[#141414] shadow-sm dark:bg-[#242424] dark:text-white'
                  : 'text-[#6B6760] hover:text-[#141414] dark:text-[#9CA3AF] dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Crisp QR Image Box */}
      <div className="flex flex-col items-center">
        <div className="flex h-[240px] w-[240px] items-center justify-center overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white p-3 shadow-sm dark:border-[#2E2E2E]">
          {qrError ? (
            <div className="flex flex-col items-center gap-2 px-3 text-center">
              <AlertCircle className="h-6 w-6 text-red-500" aria-hidden="true" />
              <p className="text-xs font-medium text-[#5E5A53]">{qrError}</p>
            </div>
          ) : displaySrc ? (
            <img
              src={displaySrc}
              alt={`QR code for ${restaurantName} menu`}
              width={216}
              height={216}
              className="h-[216px] w-[216px] object-contain"
              style={{ imageRendering: 'pixelated' }}
            />
          ) : (
            <div className="text-xs font-medium text-[#7A746C]">
              {generating ? labels.generatingQr : labels.preparingQr}
            </div>
          )}
        </div>

        <p
          className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.16em]"
          style={{ color: accentColor }}
        >
          {displayRouteHint} · {labels.scanToOpen}
        </p>

        {isPrivateUrl && (
          <p className="mt-2 flex items-start gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11.5px] leading-snug text-amber-800 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{labels.devUrlWarning}</span>
          </p>
        )}
      </div>

      {/* URL Input / Readout */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`qr-url-${slug}`}
            className="text-xs font-semibold text-[#5E5A53] dark:text-[#B5B0A6]"
          >
            {labels.targetUrl}
          </label>
          {mode === 'custom' && customUrl !== currentOriginUrl && (
            <button
              type="button"
              onClick={() => {
                setCustomUrl(currentOriginUrl);
                saveCustomBaseUrl('');
              }}
              className="inline-flex items-center gap-1 text-[11.5px] font-semibold hover:underline"
              style={{ color: accentColor }}
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{labels.resetLabel}</span>
            </button>
          )}
        </div>
        <input
          id={`qr-url-${slug}`}
          type="url"
          dir="ltr"
          readOnly={mode !== 'custom'}
          value={mode === 'custom' ? customUrl : activeUrl}
          onChange={(e) => {
            const next = e.target.value;
            setCustomUrl(next);
            if (isValidTargetUrl(next) && !isPreviewOrLocalOrigin(next)) {
              saveCustomBaseUrl(next);
            }
          }}
          placeholder="https://your-published-app-url.com"
          className={`mt-1.5 h-10 w-full rounded-xl border border-[#E5E2DC] px-3 text-xs text-[#141414] focus:border-[#D49A2A] focus:outline-none dark:border-[#2A2A2A] dark:text-white ${
            mode === 'custom'
              ? 'bg-[#F7F5F1] dark:bg-[#111111]'
              : 'bg-[#F3F0EA]/70 text-[#5E5A53] dark:bg-[#111111]/70 dark:text-[#B5B0A6]'
          }`}
        />
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleCopy}
          disabled={!activeUrl}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#DFDBD3] bg-[#F5F3EE] px-3 text-xs font-semibold text-[#141414] transition-colors hover:border-[#D49A2A]/70 disabled:opacity-50 dark:border-[#2E2E2E] dark:bg-[#1F1F1F] dark:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#2E7D41] dark:text-[#66C27C]" aria-hidden="true" />
              <span>{labels.copied}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" style={{ color: accentColor }} aria-hidden="true" />
              <span>{labels.copyLink}</span>
            </>
          )}
        </button>

        <a
          href={isValidTargetUrl(activeUrl) ? activeUrl : undefined}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#DFDBD3] bg-[#F5F3EE] px-3 text-xs font-semibold text-[#141414] transition-colors hover:border-[#D49A2A]/70 dark:border-[#2E2E2E] dark:bg-[#1F1F1F] dark:text-white ${
            !isValidTargetUrl(activeUrl) ? 'pointer-events-none opacity-50' : ''
          }`}
        >
          <ExternalLink className="h-3.5 w-3.5" style={{ color: accentColor }} aria-hidden="true" />
          <span>{labels.openLink}</span>
        </a>

        <button
          type="button"
          onClick={handleDownloadPng}
          disabled={!pngDataUrl}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 font-display text-xs font-bold text-[#0D0D0D] transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: accentColor }}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{labels.downloadPng}</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadSvg}
          disabled={!svgMarkup}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#DFDBD3] bg-white px-3 font-display text-xs font-bold text-[#141414] transition-colors hover:border-[#D49A2A]/70 disabled:opacity-50 dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{labels.downloadSvg}</span>
        </button>
      </div>
    </div>
  );
}
