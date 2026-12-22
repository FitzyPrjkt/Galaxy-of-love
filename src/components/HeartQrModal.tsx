import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Heart,
  Sparkles,
  X,
} from 'lucide-react';
import jsQR from 'jsqr';
import {
  HEART_QR_BG_COLOR,
  drawHeartQrToCanvas,
  validateQrPayload,
} from '../utils/heartQr';
import { resolvePovUrls } from '../utils/povLinks';

interface HeartQrModalProps {
  title: string;
  onClose: () => void;
}

type ScanStatus =
  | { state: 'idle' }
  | { state: 'verified'; decoded: string }
  | { state: 'warning'; message: string };

export function HeartQrModal({ title, onClose }: HeartQrModalProps) {
  const povUrls = useMemo(
    () =>
      resolvePovUrls(
        typeof window !== 'undefined' ? window.location : undefined
      ),
    []
  );

  const [draftInput, setDraftInput] = useState(povUrls.partnerUrl);
  const [activePayload, setActivePayload] = useState(povUrls.partnerUrl);
  const [copied, setCopied] = useState(false);
  const [scanStatus, setScanStatus] = useState<ScanStatus>({ state: 'idle' });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const draftValidation = useMemo(
    () => validateQrPayload(draftInput),
    [draftInput]
  );
  const activeValidation = useMemo(
    () => validateQrPayload(activePayload),
    [activePayload]
  );

  const renderAndVerify = useCallback((payload: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const layout = drawHeartQrToCanvas(canvas, payload, { posterMode: false });
    if (!layout) {
      setScanStatus({
        state: 'warning',
        message: 'Could not render QR canvas.',
      });
      return;
    }

    // Verify real rendered pixels using jsQR before showing a verified status
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    try {
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = jsQR(img.data, img.width, img.height);
      if (decoded && decoded.data === payload) {
        setScanStatus({ state: 'verified', decoded: decoded.data });
      } else {
        setScanStatus({
          state: 'warning',
          message:
            'Real-time decode failed for this input. Try a shorter message or URL.',
        });
      }
    } catch {
      setScanStatus({
        state: 'warning',
        message: 'Unable to run decoder verification in this browser.',
      });
    }
  }, []);

  useEffect(() => {
    if (!activeValidation.valid) {
      setScanStatus({ state: 'idle' });
      return;
    }
    renderAndVerify(activeValidation.value);
  }, [activeValidation, renderAndVerify]);

  function handleGenerate(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!draftValidation.valid) return;
    setActivePayload(draftValidation.value);
    if (draftValidation.value === activeValidation.value) {
      renderAndVerify(draftValidation.value);
    }
  }

  async function handleCopy() {
    if (!activeValidation.valid) return;
    try {
      await navigator.clipboard.writeText(activeValidation.value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function handleDownload() {
    if (!activeValidation.valid) return;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = 1024;
    exportCanvas.height = 1024;
    drawHeartQrToCanvas(exportCanvas, activeValidation.value, {
      posterMode: true,
      title,
      subtitle: 'Scan this heart QR code with your phone camera',
    });

    const dataUrl = exportCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    const isCreatorTarget = activeValidation.value === povUrls.creatorUrl;
    const isPartnerTarget = activeValidation.value === povUrls.partnerUrl;
    link.download = isCreatorTarget
      ? 'heart-qr-pov-kamu.png'
      : isPartnerTarget
        ? 'heart-qr-pov-dia.png'
        : 'heart-qr-code.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function handleSelectPov(targetUrl: string) {
    setDraftInput(targetUrl);
    setActivePayload(targetUrl);
  }

  const activeTarget =
    activePayload === povUrls.partnerUrl
      ? 'partner'
      : activePayload === povUrls.creatorUrl
        ? 'creator'
        : 'custom';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-5 bg-[#050208]/92"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="heart-qr-modal-title"
        className="animate-modal-enter relative w-full max-w-lg max-h-[92vh] overflow-y-auto galaxy-scroll rounded-3xl border border-[#ffb6d2]/28 px-5 py-6 sm:px-7 sm:py-7 text-center"
        style={{
          background: '#140914',
          boxShadow: '0 28px 80px rgba(0, 0, 0, 0.85)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Heart QR modal"
          className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/8 text-[#ffe3ee] hover:bg-white/15 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <h2
          id="heart-qr-modal-title"
          className="font-display text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-[#ffe2ee] pr-7 pl-7"
        >
          Heart QR Code Generator
        </h2>
        <p className="mt-1.5 text-xs sm:text-sm text-[#f2c4d7]/85">
          One unified rose-pink heart formed from real Level-H QR modules.
        </p>

        {/* Clean soft-ivory canvas frame for crisp smartphone camera scanning */}
        <div className="mx-auto mt-5 flex flex-col items-center justify-center">
          {activeValidation.valid ? (
            <div
              className="rounded-2xl p-2 shadow-[0_14px_40px_rgba(0,0,0,0.45)] ring-1 ring-[#ffb6d2]/30"
              style={{ backgroundColor: HEART_QR_BG_COLOR }}
            >
              <canvas
                ref={canvasRef}
                width={640}
                height={640}
                data-testid="heart-qr-canvas"
                aria-label="Unified single-color rose-pink heart QR code"
                className="block w-[252px] h-[252px] sm:w-[280px] sm:h-[280px] rounded-xl"
              />
            </div>
          ) : (
            <div className="flex h-[252px] w-[252px] items-center justify-center rounded-2xl border border-[#ff7aa2]/35 bg-black/30 p-5 text-xs text-[#ffd6e6]">
              {activeValidation.error}
            </div>
          )}

          {/* Real-time jsQR decoder status */}
          {scanStatus.state === 'verified' && (
            <div
              data-testid="qr-scan-status"
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#2f0f21] px-3 py-1 text-[11px] font-medium text-[#ffb8d5] border border-[#e83e83]/45"
            >
              <CheckCircle2
                className="w-3.5 h-3.5 text-[#E83E83] shrink-0"
                aria-hidden="true"
              />
              <span>Scan verified by decoder (Level H)</span>
            </div>
          )}
          {scanStatus.state === 'warning' && (
            <div
              data-testid="qr-scan-status"
              role="alert"
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#3d1222] px-3 py-1.5 text-[11px] font-medium text-[#ffc0d2] border border-[#ff6b98]/40"
            >
              <AlertTriangle
                className="w-3.5 h-3.5 text-[#ff789e] shrink-0"
                aria-hidden="true"
              />
              <span>{scanStatus.message}</span>
            </div>
          )}
        </div>

        {/* Quick POV Selector */}
        <div
          className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-white/6 p-1"
          role="group"
          aria-label="Choose QR destination"
        >
          <button
            type="button"
            onClick={() => handleSelectPov(povUrls.partnerUrl)}
            aria-pressed={activeTarget === 'partner'}
            className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTarget === 'partner'
                ? 'bg-[#E83E83] text-white'
                : 'text-[#f2c4d7] hover:text-white'
            }`}
          >
            POV Dia (/)
          </button>
          <button
            type="button"
            onClick={() => handleSelectPov(povUrls.creatorUrl)}
            aria-pressed={activeTarget === 'creator'}
            className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTarget === 'creator'
                ? 'bg-[#E83E83] text-white'
                : 'text-[#f2c4d7] hover:text-white'
            }`}
          >
            POV Kamu (/studio)
          </button>
        </div>

        {/* Input + Generate Form */}
        <form onSubmit={handleGenerate} className="mt-4 text-left">
          <label
            htmlFor="heart-qr-input"
            className="block text-xs font-medium text-[#f5c7da] mb-1.5"
          >
            URL or Custom Message
          </label>
          <div className="flex items-center gap-2">
            <input
              id="heart-qr-input"
              type="text"
              value={draftInput}
              onChange={(e) => setDraftInput(e.target.value)}
              placeholder="https://... or I love you forever"
              className="flex-1 min-w-0 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#E83E83]"
            />
            <button
              type="submit"
              disabled={!draftValidation.valid}
              className="inline-flex h-[40px] items-center gap-1.5 rounded-xl bg-[#E83E83] px-4 text-xs sm:text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Generate</span>
            </button>
          </div>
          {!draftValidation.valid && (
            <p role="alert" className="mt-1.5 text-xs text-[#ff99bb]">
              {draftValidation.error}
            </p>
          )}
          {draftValidation.valid && draftValidation.warning && (
            <p className="mt-1.5 text-xs text-[#f5b8d0]/90">
              {draftValidation.warning}
            </p>
          )}
        </form>

        {/* Action Buttons */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!activeValidation.valid}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#E83E83] px-6 py-2.5 text-xs sm:text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Download PNG</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopy()}
            disabled={!activeValidation.valid}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/6 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#ffe3ee] hover:bg-white/14 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check
                  className="w-3.5 h-3.5 text-[#ff8fbc]"
                  aria-hidden="true"
                />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-xs sm:text-sm font-medium text-[#ffe3ee] hover:bg-white/12 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Back</span>
            <Heart
              className="w-3.5 h-3.5 fill-current shrink-0"
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Concise technical transparency note */}
        <p className="mt-5 text-[11px] leading-relaxed text-[#e6bfd0]/70">
          All modules and finder patterns share one solid #E83E83 tone on #FFF9FC ivory. Because upright heart cropping destroys mandatory finder patterns on real URLs, the intact Level-H matrix connects seamlessly to data-derived upper curves with minimal 1-module finder separators.
        </p>
      </div>
    </div>
  );
}
