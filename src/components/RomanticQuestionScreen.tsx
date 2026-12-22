import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  clampPositionToViewport,
  generateHeartBurst,
  generateStarField,
  pickEvasiveNoPosition,
  type Point2D,
} from '../utils/openingMotion';

interface RomanticQuestionScreenProps {
  onAccept: () => void;
}

export function RomanticQuestionScreen({ onAccept }: RomanticQuestionScreenProps) {
  const [noPos, setNoPos] = useState<Point2D | null>(null);
  const [escapeCount, setEscapeCount] = useState(0);
  const [accepted, setAccepted] = useState(false);

  const yesButtonRef = useRef<HTMLButtonElement | null>(null);
  const noButtonRef = useRef<HTMLButtonElement | null>(null);
  const lastDodgeAtRef = useRef(0);
  const acceptedRef = useRef(false);

  const stars = useMemo(() => generateStarField(64, 2026), []);
  const dust = useMemo(() => generateStarField(18, 909), []);
  const burstHearts = useMemo(() => generateHeartBurst(26, 777), []);

  const dodgeNoButton = useCallback((force = false) => {
    if (acceptedRef.current) return;
    const now = performance.now();
    if (!force && now - lastDodgeAtRef.current < 90) return;
    lastDodgeAtRef.current = now;

    const noBtn = noButtonRef.current;
    const yesBtn = yesButtonRef.current;
    if (!noBtn || !yesBtn) return;

    const noRect = noBtn.getBoundingClientRect();
    const yesRect = yesBtn.getBoundingClientRect();
    const viewport = {
      width: window.innerWidth,
      height: window.innerHeight,
    };

    setNoPos((prev) =>
      pickEvasiveNoPosition(
        viewport,
        { width: noRect.width || 116, height: noRect.height || 46 },
        {
          left: yesRect.left,
          top: yesRect.top,
          width: yesRect.width || 120,
          height: yesRect.height || 46,
        },
        prev ?? { left: noRect.left, top: noRect.top },
        Math.random,
        20
      )
    );
    setEscapeCount((c) => c + 1);
  }, []);

  // Desktop proximity avoidance so the cursor can't easily sneak onto the NO button
  useEffect(() => {
    function handlePointerMove(e: PointerEvent) {
      if (acceptedRef.current || e.pointerType !== 'mouse') return;
      const noBtn = noButtonRef.current;
      if (!noBtn) return;
      const rect = noBtn.getBoundingClientRect();
      const pad = 42;
      const near =
        e.clientX >= rect.left - pad &&
        e.clientX <= rect.right + pad &&
        e.clientY >= rect.top - pad &&
        e.clientY <= rect.bottom + pad;
      if (near) {
        dodgeNoButton(false);
      }
    }

    function handleResize() {
      const noBtn = noButtonRef.current;
      if (!noBtn) return;
      const rect = noBtn.getBoundingClientRect();
      setNoPos((prev) => {
        if (!prev) return null;
        return clampPositionToViewport(
          prev,
          { width: rect.width || 116, height: rect.height || 46 },
          { width: window.innerWidth, height: window.innerHeight },
          20
        );
      });
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
    };
  }, [dodgeNoButton]);

  function handleYesClick() {
    if (acceptedRef.current) return;
    acceptedRef.current = true;
    setAccepted(true);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    window.setTimeout(() => {
      onAccept();
    }, prefersReduced ? 150 : 1350);
  }

  return (
    <section
      aria-label="Romantic opening question"
      data-testid="question-screen"
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden select-none touch-none px-5 ${
        accepted ? 'pointer-events-none' : ''
      }`}
    >
      {/* Fading dark burgundy & purple nebula backdrop */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-[1100ms] ease-out ${
          accepted ? 'opacity-0' : 'opacity-100'
        }`}
        style={{
          background:
            'radial-gradient(ellipse at 50% 30%, #4b1236 0%, #240928 46%, #0b0412 100%)',
        }}
      >
        <div
          className="absolute -top-24 left-1/2 -translate-x-1/2 w-[min(92vw,760px)] h-[min(60vh,480px)] rounded-full opacity-45 animate-nebula-pulse"
          style={{
            background:
              'radial-gradient(circle, rgba(232, 62, 131, 0.36) 0%, rgba(126, 34, 120, 0.18) 48%, rgba(11, 4, 18, 0) 74%)',
          }}
        />
        <div
          className="absolute -bottom-28 right-[10%] w-[min(75vw,520px)] h-[min(50vh,380px)] rounded-full opacity-35 animate-nebula-pulse"
          style={{
            background:
              'radial-gradient(circle, rgba(168, 55, 148, 0.32) 0%, rgba(58, 12, 52, 0.14) 55%, rgba(11, 4, 18, 0) 76%)',
          }}
        />
        {stars.map((star) => (
          <span
            key={star.id}
            className="absolute rounded-full bg-[#ffe8f1] animate-twinkle-star"
            style={{
              left: `${star.xPct}%`,
              top: `${star.yPct}%`,
              width: `${star.sizePx}px`,
              height: `${star.sizePx}px`,
              opacity: star.opacity,
              animationDuration: `${star.durationSec}s`,
              animationDelay: `${star.delaySec}s`,
            }}
          />
        ))}
        {dust.map((particle) => (
          <span
            key={`dust-${particle.id}`}
            className="absolute rounded-full bg-[#ff7ab2] animate-float-drift"
            style={{
              left: `${particle.xPct}%`,
              top: `${particle.yPct}%`,
              width: `${particle.sizePx + 1.8}px`,
              height: `${particle.sizePx + 1.8}px`,
              opacity: 0.22 + particle.opacity * 0.25,
              animationDuration: `${particle.durationSec * 2.4}s`,
              animationDelay: `${particle.delaySec}s`,
            }}
          />
        ))}
      </div>

      {/* Centered romantic question card */}
      <div
        className={`relative z-10 w-full max-w-[440px] rounded-3xl border border-[#ffb6d2]/25 px-7 py-9 sm:px-10 sm:py-11 text-center transition-all duration-500 ${
          accepted ? 'scale-[0.96] opacity-0' : 'animate-soft-fade-up scale-100 opacity-100'
        }`}
        style={{
          background:
            'linear-gradient(165deg, rgba(56, 16, 44, 0.88) 0%, rgba(22, 8, 26, 0.94) 100%)',
          boxShadow:
            '0 28px 90px rgba(0, 0, 0, 0.65), 0 0 65px rgba(232, 62, 131, 0.16)',
        }}
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#e83e83]/18 border border-[#ff8fbe]/30 text-2xl animate-heartbeat-soft"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6 fill-[#ff5c9e]"
            aria-hidden="true"
          >
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </div>

        <h1 className="font-display text-[1.75rem] sm:text-[2.15rem] font-semibold leading-tight tracking-tight text-[#fff1f6]">
          Am I still your favorite person?
        </h1>

        <p className="mt-3 text-xs sm:text-sm text-[#f3c4d9]/80 min-h-[1.25rem]">
          {escapeCount >= 2
            ? 'Looks like there is only one right answer…'
            : 'Take a deep breath and answer honestly.'}
        </p>

        {/* Action buttons */}
        <div className="mt-7 flex items-center justify-center gap-3.5 min-h-[48px]">
          <button
            ref={yesButtonRef}
            type="button"
            data-testid="question-yes-btn"
            onClick={handleYesClick}
            className="relative z-20 inline-flex h-[46px] min-w-[122px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff4e92] to-[#d42c72] px-7 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(232,62,131,0.42)] hover:brightness-110 active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
          >
            <span>YES</span>
            <span aria-hidden="true">❤️</span>
          </button>

          {!noPos && (
            <button
              ref={noButtonRef}
              type="button"
              tabIndex={-1}
              data-testid="question-no-btn"
              onPointerEnter={() => dodgeNoButton(true)}
              onPointerDown={(e) => {
                e.stopPropagation();
                dodgeNoButton(true);
              }}
              onTouchStart={(e) => {
                e.stopPropagation();
                dodgeNoButton(true);
              }}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                dodgeNoButton(true);
              }}
              onFocus={(e) => {
                e.currentTarget.blur();
                dodgeNoButton(true);
              }}
              className="relative z-20 inline-flex h-[46px] min-w-[110px] items-center justify-center gap-2 rounded-full border border-[#ffb6d2]/28 bg-[#251029]/90 px-6 text-sm font-medium text-[#f5d3e1] transition-transform cursor-pointer whitespace-nowrap touch-none"
            >
              <span>NO</span>
              <span aria-hidden="true">💔</span>
            </button>
          )}
        </div>
      </div>

      {/* Floating evasive NO button once triggered */}
      {noPos && !accepted && (
        <button
          ref={noButtonRef}
          type="button"
          tabIndex={-1}
          data-testid="question-no-btn"
          onPointerEnter={() => dodgeNoButton(true)}
          onPointerDown={(e) => {
            e.stopPropagation();
            dodgeNoButton(true);
          }}
          onTouchStart={(e) => {
            e.stopPropagation();
            dodgeNoButton(true);
          }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            dodgeNoButton(true);
          }}
          onFocus={(e) => {
            e.currentTarget.blur();
            dodgeNoButton(true);
          }}
          className="fixed z-40 inline-flex h-[46px] min-w-[110px] items-center justify-center gap-2 rounded-full border border-[#ffb6d2]/32 bg-[#2a112e]/95 px-6 text-sm font-medium text-[#f8d7e4] shadow-[0_12px_30px_rgba(0,0,0,0.5)] cursor-pointer whitespace-nowrap touch-none"
          style={{
            left: `${noPos.left}px`,
            top: `${noPos.top}px`,
            transition:
              'left 260ms cubic-bezier(0.22, 1, 0.36, 1), top 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <span>NO</span>
          <span aria-hidden="true">💔</span>
        </button>
      )}

      {/* Celebratory heart burst animation when YES is clicked */}
      {accepted && (
        <div
          aria-hidden="true"
          data-testid="yes-heart-burst"
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
        >
          {burstHearts.map((heart) => (
            <svg
              key={heart.id}
              viewBox="0 0 24 24"
              className="absolute h-7 w-7 animate-burst-heart"
              style={
                {
                  fill: heart.color,
                  '--dx': `${heart.dxPx}px`,
                  '--dy': `${heart.dyPx}px`,
                  '--rot': `${heart.rotationDeg}deg`,
                  '--sc': `${heart.scale}`,
                  animationDelay: `${heart.delayMs}ms`,
                } as React.CSSProperties
              }
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          ))}
        </div>
      )}
    </section>
  );
}
