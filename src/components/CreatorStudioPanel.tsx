import { useMemo, useState } from 'react';
import { Check, Copy, Eye, Heart, QrCode, Settings2 } from 'lucide-react';
import type { GalaxyGiftConfig } from '../types';
import { resolvePovUrls } from '../utils/povLinks';

interface CreatorStudioPanelProps {
  config: GalaxyGiftConfig;
  onOpenQr: () => void;
  onOpenCustomize: () => void;
  onPreviewFlow: () => void;
  onEnterGalaxy: () => void;
}

export function CreatorStudioPanel({
  config,
  onOpenQr,
  onOpenCustomize,
  onPreviewFlow,
  onEnterGalaxy,
}: CreatorStudioPanelProps) {
  const povUrls = useMemo(
    () =>
      resolvePovUrls(
        typeof window !== 'undefined' ? window.location : undefined
      ),
    []
  );
  const [copiedKey, setCopiedKey] = useState<'partner' | 'creator' | null>(null);

  async function handleCopyLink(key: 'partner' | 'creator', url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      setCopiedKey(null);
    }
  }

  return (
    <section
      aria-label="Creator studio"
      data-testid="creator-studio-panel"
      className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto galaxy-scroll p-4 sm:p-5"
      style={{
        background:
          'radial-gradient(ellipse at 50% 35%, #4a1335 0%, #1d0821 50%, #09030f 100%)',
      }}
    >
      <div
        className="animate-modal-enter my-auto w-full max-w-md rounded-3xl border border-[#ffb6d2]/28 px-6 py-7 sm:px-8 sm:py-9 text-center"
        style={{
          background: '#160916',
          boxShadow: '0 28px 80px rgba(0, 0, 0, 0.72)',
        }}
      >
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#ff8fbc]">
          Creator Studio
        </p>
        <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#fff0f6]">
          {config.introTitle}
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-[#e8bfd0]/85 leading-relaxed">
          Manage your gift photos, messages, and Heart QR code here. When your partner scans the QR, she only sees the romantic loading screen, question, and 3D galaxy.
        </p>

        {/* Shareable links (auto-adapts to your Vercel domain once deployed) */}
        <div className="mt-5 divide-y divide-white/10 rounded-2xl border border-white/12 bg-black/25 text-left">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#ff9dc4]">
                Link POV Dia (Partner)
              </p>
              <p
                data-testid="partner-pov-url"
                className="truncate text-xs text-[#f5d8e4]"
                title={povUrls.partnerUrl}
              >
                {povUrls.partnerUrl}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyLink('partner', povUrls.partnerUrl)}
              aria-label="Copy Partner POV link"
              className="inline-flex h-8 min-w-[68px] shrink-0 items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/6 px-2.5 text-[11px] font-medium text-[#ffe3ee] hover:bg-white/14 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedKey === 'partner' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#ff8fbc]" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#ff9dc4]">
                Link POV Kamu (Studio)
              </p>
              <p
                data-testid="creator-pov-url"
                className="truncate text-xs text-[#f5d8e4]"
                title={povUrls.creatorUrl}
              >
                {povUrls.creatorUrl}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyLink('creator', povUrls.creatorUrl)}
              aria-label="Copy Creator POV link"
              className="inline-flex h-8 min-w-[68px] shrink-0 items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/6 px-2.5 text-[11px] font-medium text-[#ffe3ee] hover:bg-white/14 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedKey === 'creator' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#ff8fbc]" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          <button
            type="button"
            onClick={onOpenQr}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#E83E83] px-6 py-3 text-sm font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Heart QR Generator</span>
          </button>

          <button
            type="button"
            onClick={onOpenCustomize}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#ffb6d2]/28 bg-white/6 px-6 py-3 text-sm font-medium text-[#ffe3ee] hover:bg-white/14 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Settings2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Edit Messages &amp; Photos</span>
          </button>

          <div className="mt-1 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onPreviewFlow}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/4 px-4 py-2.5 text-xs font-medium text-[#f5d3e1] hover:bg-white/12 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Preview Her View</span>
            </button>

            <button
              type="button"
              onClick={onEnterGalaxy}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/4 px-4 py-2.5 text-xs font-medium text-[#f5d3e1] hover:bg-white/12 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Heart className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
              <span>Open 3D Galaxy</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
