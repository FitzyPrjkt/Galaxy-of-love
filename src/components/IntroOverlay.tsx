import { useMemo } from 'react';
import { Heart, QrCode, Settings2 } from 'lucide-react';
import type { GalaxyGiftConfig } from '../types';
import { getIllustrationDataUrl } from '../three/illustrations';

interface IntroOverlayProps {
  config: GalaxyGiftConfig;
  isEntering: boolean;
  onEnter: () => void;
  onOpenCustomize: () => void;
  onOpenQr: () => void;
}

export function IntroOverlay({
  config,
  isEntering,
  onEnter,
  onOpenCustomize,
  onOpenQr,
}: IntroOverlayProps) {
  const artworkSrc = useMemo(() => {
    const firstCustom = config.memories[0]?.customImageUrl;
    return firstCustom || getIllustrationDataUrl('embrace');
  }, [config.memories]);

  return (
    <div
      className={`fixed inset-0 z-20 flex flex-col items-center justify-center p-5 transition-opacity duration-500 ${
        isEntering ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        className="animate-soft-fade-up w-full max-w-md rounded-3xl px-8 py-9 text-center border border-[#ffb6d2]/24"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, rgba(118, 30, 68, 0.44), rgba(14, 6, 16, 0.94) 70%)',
          boxShadow:
            '0 28px 80px rgba(0, 0, 0, 0.78), 0 0 80px rgba(255, 78, 148, 0.16)',
        }}
      >
        <h1 className="font-display text-3xl sm:text-[2.45rem] font-semibold leading-[1.12] tracking-tight text-[#ffe3ee] [text-wrap:balance]">
          {config.introTitle}
        </h1>

        <div className="mx-auto mt-7 mb-6 w-40 h-40 sm:w-44 sm:h-44 rounded-2xl overflow-hidden border border-[#ffd0e2]/25 bg-[#160814]">
          <img
            src={artworkSrc}
            alt="Cute romantic couple hugging"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <p className="text-sm sm:text-[0.95rem] font-medium tracking-wide text-[#f7c9dc]/90">
          {config.introSubtitle}
        </p>

        <div className="mt-7 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onEnter}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#ff4e92] via-[#ff6aa4] to-[#e13c80] px-8 py-3.5 text-sm font-semibold text-white transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb3d1] whitespace-nowrap cursor-pointer"
            style={{
              boxShadow: '0 10px 30px rgba(255, 78, 146, 0.42)',
            }}
          >
            <Heart className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
            <span>{config.enterButtonText}</span>
          </button>

          <div className="flex items-center justify-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onOpenQr}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#f5b8d2]/85 hover:text-white transition-colors rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb3d1] whitespace-nowrap cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Heart QR</span>
            </button>

            <span className="text-[#f5b8d2]/30" aria-hidden="true">·</span>

            <button
              type="button"
              onClick={onOpenCustomize}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#f5b8d2]/80 hover:text-white transition-colors rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb3d1] whitespace-nowrap cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Customize</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
