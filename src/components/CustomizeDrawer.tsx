import { useState, type ChangeEvent } from 'react';
import { RotateCcw, Upload, X } from 'lucide-react';
import type { GalaxyGiftConfig, MemoryCardData } from '../types';
import { parseOrbitPhrases } from '../utils/galaxyMath';
import { getIllustrationDataUrl } from '../three/illustrations';

interface CustomizeDrawerProps {
  config: GalaxyGiftConfig;
  onSave: (nextConfig: GalaxyGiftConfig) => void;
  onReset: () => void;
  onClose: () => void;
}

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format'));
      img.onload = () => {
        const maxSide = 512;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas is unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function CustomizeDrawer({
  config,
  onSave,
  onReset,
  onClose,
}: CustomizeDrawerProps) {
  const [introTitle, setIntroTitle] = useState(config.introTitle);
  const [introSubtitle, setIntroSubtitle] = useState(config.introSubtitle);
  const [enterButtonText, setEnterButtonText] = useState(config.enterButtonText);
  const [phrasesText, setPhrasesText] = useState(config.orbitPhrases.join('\n'));
  const [memories, setMemories] = useState<MemoryCardData[]>(config.memories);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'general' | 'memories'>('general');

  function updateMemoryField(
    index: number,
    patch: Partial<Pick<MemoryCardData, 'title' | 'message' | 'customImageUrl'>>
  ) {
    setMemories((prev) =>
      prev.map((m, idx) => (idx === index ? { ...m, ...patch } : m))
    );
  }

  async function handlePhotoUpload(
    index: number,
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select an image file (JPG, PNG, or WebP).');
      return;
    }
    try {
      setErrorMsg(null);
      const dataUrl = await resizeImageToDataUrl(file);
      updateMemoryField(index, { customImageUrl: dataUrl });
    } catch {
      setErrorMsg('Could not process this photo. Please try another image.');
    }
  }

  function handleSave() {
    if (!introTitle.trim()) {
      setErrorMsg('Main title cannot be empty.');
      setActiveTab('general');
      return;
    }
    const parsedPhrases = parseOrbitPhrases(phrasesText);
    if (parsedPhrases.length === 0) {
      setErrorMsg('Please include at least one orbiting phrase.');
      setActiveTab('general');
      return;
    }

    onSave({
      ...config,
      introTitle: introTitle.trim().slice(0, 60),
      introSubtitle: introSubtitle.trim().slice(0, 80) || config.introSubtitle,
      enterButtonText:
        enterButtonText.trim().slice(0, 40) || config.enterButtonText,
      orbitPhrases: parsedPhrases,
      memories: memories.map((m) => ({
        ...m,
        title: m.title.trim().slice(0, 48) || 'Our Memory',
        message: m.message.trim().slice(0, 320) || 'Forever with you.',
      })),
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-end bg-[#050208]/72"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="customize-drawer-title"
        className="relative flex h-full w-full max-w-md flex-col border-l border-[#ffb6d2]/20 bg-[#120813] text-[#fdf2f4]"
        style={{
          boxShadow: '-20px 0 60px rgba(0, 0, 0, 0.72)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2
              id="customize-drawer-title"
              className="font-display text-xl font-semibold text-[#ffe3ee]"
            >
              Customize Gift
            </h2>
            <p className="text-xs text-[#e8bfd0]/75 mt-0.5">
              Saved automatically on this device
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customize panel"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/6 text-[#ffe3ee] hover:bg-white/14 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-white/10 px-6 py-3">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'general'
                ? 'bg-[#ff4e92] text-white'
                : 'bg-white/5 text-[#e8bfd0] hover:text-white'
            }`}
          >
            Title &amp; Phrases
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('memories')}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'memories'
                ? 'bg-[#ff4e92] text-white'
                : 'bg-white/5 text-[#e8bfd0] hover:text-white'
            }`}
          >
            Memory Cards (6)
          </button>
        </div>

        {/* Content */}
        <div className="galaxy-scroll flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-[#ff7aa2]/40 bg-[#4a1226] px-4 py-2.5 text-xs text-[#ffdbe6]"
            >
              {errorMsg}
            </div>
          )}

          {activeTab === 'general' ? (
            <>
              <div>
                <label
                  htmlFor="cfg-title"
                  className="block text-xs font-medium text-[#f5c7da] mb-1.5"
                >
                  Opening Title
                </label>
                <input
                  id="cfg-title"
                  type="text"
                  maxLength={60}
                  value={introTitle}
                  onChange={(e) => setIntroTitle(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#ff70a8]"
                />
              </div>

              <div>
                <label
                  htmlFor="cfg-subtitle"
                  className="block text-xs font-medium text-[#f5c7da] mb-1.5"
                >
                  Subtitle
                </label>
                <input
                  id="cfg-subtitle"
                  type="text"
                  maxLength={80}
                  value={introSubtitle}
                  onChange={(e) => setIntroSubtitle(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#ff70a8]"
                />
              </div>

              <div>
                <label
                  htmlFor="cfg-btn"
                  className="block text-xs font-medium text-[#f5c7da] mb-1.5"
                >
                  Enter Button Text
                </label>
                <input
                  id="cfg-btn"
                  type="text"
                  maxLength={40}
                  value={enterButtonText}
                  onChange={(e) => setEnterButtonText(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#ff70a8]"
                />
              </div>

              <div>
                <label
                  htmlFor="cfg-phrases"
                  className="block text-xs font-medium text-[#f5c7da] mb-1.5"
                >
                  Orbiting Love Phrases (one per line)
                </label>
                <textarea
                  id="cfg-phrases"
                  rows={8}
                  value={phrasesText}
                  onChange={(e) => setPhrasesText(e.target.value)}
                  className="galaxy-scroll w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#ff70a8] resize-none"
                />
                <p className="mt-1.5 text-xs text-[#d8adc0]/70">
                  Up to 24 short phrases so the 3D orbit stays balanced.
                </p>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              {memories.map((mem, idx) => {
                const preview =
                  mem.customImageUrl || getIllustrationDataUrl(mem.illustration);
                return (
                  <div
                    key={mem.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={preview}
                        alt={mem.title}
                        className="h-14 w-14 rounded-xl object-cover border border-white/15 shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-2">
                        <label
                          htmlFor={`mem-title-${idx}`}
                          className="block text-xs font-medium text-[#f5c7da]"
                        >
                          Card {idx + 1}
                        </label>
                        <div className="flex items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 rounded-lg bg-white/8 px-2.5 py-1.5 text-xs font-medium text-[#ffe3ee] hover:bg-white/14 transition-colors cursor-pointer whitespace-nowrap">
                            <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Change Photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={(e) => void handlePhotoUpload(idx, e)}
                            />
                          </label>
                          {mem.customImageUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                updateMemoryField(idx, { customImageUrl: undefined })
                              }
                              className="text-xs text-[#f5a8c5] hover:text-white cursor-pointer"
                            >
                              Use illustration
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <input
                        id={`mem-title-${idx}`}
                        type="text"
                        maxLength={48}
                        value={mem.title}
                        aria-label={`Card ${idx + 1} title`}
                        onChange={(e) =>
                          updateMemoryField(idx, { title: e.target.value })
                        }
                        className="w-full rounded-lg border border-white/12 bg-black/35 px-3 py-2 text-sm text-white focus:outline-none focus:border-[#ff70a8]"
                      />
                    </div>

                    <div>
                      <textarea
                        rows={3}
                        maxLength={320}
                        value={mem.message}
                        aria-label={`Card ${idx + 1} quote`}
                        onChange={(e) =>
                          updateMemoryField(idx, { message: e.target.value })
                        }
                        className="w-full rounded-lg border border-white/12 bg-black/35 px-3 py-2 text-xs leading-relaxed text-white focus:outline-none focus:border-[#ff70a8] resize-none"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between gap-3 border-t border-white/10 px-6 py-4">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 px-3.5 py-2.5 text-xs font-medium text-[#e8bfd0] hover:text-white hover:bg-white/8 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-xs font-medium text-[#e8bfd0] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="rounded-xl bg-gradient-to-r from-[#ff4e92] to-[#d93678] px-5 py-2.5 text-xs font-semibold text-white hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
            >
              Save Gift
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
