import { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import type { MemoryCardData } from '../types';
import { getIllustrationDataUrl } from '../three/illustrations';

interface MemoryModalProps {
  memory: MemoryCardData;
  index: number;
  total: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function MemoryModal({
  memory,
  index,
  total,
  onClose,
  onPrev,
  onNext,
}: MemoryModalProps) {
  const artworkSrc = useMemo(
    () => memory.customImageUrl || getIllustrationDataUrl(memory.illustration),
    [memory.customImageUrl, memory.illustration]
  );

  const isGolden = memory.illustration === 'eternity' && !memory.customImageUrl;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-5 bg-[#050208]/72"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="memory-modal-title"
        className="animate-modal-enter relative w-full max-w-md rounded-3xl px-7 py-8 sm:px-8 text-center border"
        style={{
          borderColor: isGolden
            ? 'rgba(255, 214, 152, 0.34)'
            : 'rgba(255, 174, 210, 0.3)',
          background: isGolden
            ? 'radial-gradient(circle at 50% 0%, rgba(128, 72, 24, 0.48), rgba(20, 10, 10, 0.94) 70%)'
            : 'radial-gradient(circle at 50% 0%, rgba(110, 32, 68, 0.5), rgba(18, 8, 18, 0.94) 70%)',
          boxShadow: isGolden
            ? '0 26px 70px rgba(0, 0, 0, 0.78), 0 0 54px rgba(245, 176, 86, 0.18)'
            : '0 26px 70px rgba(0, 0, 0, 0.78), 0 0 54px rgba(255, 78, 148, 0.2)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-xs font-medium text-[#f5bfd5]/75 tabular-nums mb-4">
          Memory {index + 1} / {total}
        </p>

        <div className="mx-auto w-44 h-44 sm:w-48 sm:h-48 rounded-2xl overflow-hidden border border-white/15 bg-[#120710]">
          <img
            src={artworkSrc}
            alt={memory.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <h2
          id="memory-modal-title"
          className={`font-display mt-6 text-2xl sm:text-[1.8rem] font-semibold tracking-tight [text-wrap:balance] ${
            isGolden ? 'text-[#ffe6bd]' : 'text-[#ffe2ee]'
          }`}
        >
          {memory.title}
        </h2>

        <p
          className={`font-display italic mt-3.5 text-base sm:text-[1.06rem] leading-relaxed max-w-sm mx-auto ${
            isGolden ? 'text-[#ffedd0]/95' : 'text-[#fde6f0]/92'
          }`}
        >
          &ldquo;{memory.message}&rdquo;
        </p>

        <div className="mt-7 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous memory"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#ffe3ee] hover:bg-white/12 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb3d1] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className={`inline-flex items-center justify-center gap-2 rounded-full px-7 py-2.5 text-sm font-semibold text-white transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap cursor-pointer ${
              isGolden
                ? 'bg-gradient-to-r from-[#d98a3c] to-[#b85a2b] focus-visible:outline-[#ffd9a3]'
                : 'bg-gradient-to-r from-[#ff4e92] to-[#d93678] focus-visible:outline-[#ffb3d1]'
            }`}
          >
            <span>Back</span>
            <Heart className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Next memory"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#ffe3ee] hover:bg-white/12 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb3d1] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
