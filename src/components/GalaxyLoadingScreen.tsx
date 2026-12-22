import { useEffect, useMemo, useState } from 'react';
import {
  generateStarField,
  shouldAdvanceFromLoading,
} from '../utils/openingMotion';

interface GalaxyLoadingScreenProps {
  homepageReady: boolean;
  onComplete: () => void;
}

const MIN_LOADING_MS = 4200;
const MAX_WAIT_MS = 7000;

export function GalaxyLoadingScreen({
  homepageReady,
  onComplete,
}: GalaxyLoadingScreenProps) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [exiting, setExiting] = useState(false);

  const stars = useMemo(() => generateStarField(78, 4040), []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const minMs = prefersReduced ? 650 : MIN_LOADING_MS;

    const startTime = performance.now();
    let timerId = 0;

    const tick = () => {
      const nextElapsed = performance.now() - startTime;
      setElapsedMs(nextElapsed);

      if (shouldAdvanceFromLoading(nextElapsed, homepageReady, minMs, MAX_WAIT_MS)) {
        setExiting(true);
        timerId = window.setTimeout(onComplete, prefersReduced ? 120 : 850);
        return;
      }

      timerId = window.setTimeout(tick, 90);
    };

    timerId = window.setTimeout(tick, 90);
    return () => window.clearTimeout(timerId);
  }, [homepageReady, onComplete]);

  const progressPct = Math.min(
    homepageReady ? 100 : 94,
    Math.round((elapsedMs / MIN_LOADING_MS) * 100)
  );
  const statusText =
    elapsedMs < 2100
      ? 'Preparing our Universe...'
      : 'Gathering all the stars for you...';

  return (
    <section
      aria-live="polite"
      aria-label="Loading Galaxy of Love"
      data-testid="galaxy-loading-screen"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-6 text-center transition-all duration-[850ms] ease-out ${
        exiting ? 'opacity-0 scale-[1.03]' : 'opacity-100 scale-100'
      }`}
      style={{
        background:
          'radial-gradient(ellipse at 50% 42%, #52143a 0%, #260a2a 48%, #090310 100%)',
      }}
    >
      {/* Nebula cloud glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(95vw,680px)] h-[min(95vw,680px)] rounded-full opacity-50 animate-nebula-pulse"
        style={{
          background:
            'radial-gradient(circle, rgba(255, 78, 146, 0.34) 0%, rgba(162, 42, 134, 0.18) 42%, rgba(9, 3, 16, 0) 72%)',
        }}
      />

      {/* Twinkling starfield */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {stars.map((star) => (
          <span
            key={star.id}
            className="absolute rounded-full bg-[#fff0f6] animate-twinkle-star"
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
      </div>

      {/* Central orbiting heart galaxy emblem */}
      <div className="relative flex h-[220px] w-[220px] sm:h-[252px] sm:w-[252px] items-center justify-center">
        {/* Outer elliptical orbit with small planet */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-[#ffb6d2]/22 animate-orbit-spin"
        >
          <span
            className="absolute -top-2 left-1/2 -translate-x-1/2 h-4 w-4 rounded-full"
            style={{
              background:
                'radial-gradient(circle at 35% 35%, #ffd9e8, #e83e83 70%, #7d1947)',
              boxShadow: '0 0 14px rgba(255, 110, 170, 0.7)',
            }}
          />
          <span
            className="absolute bottom-3 left-6 h-1.5 w-1.5 rounded-full bg-[#fff1f6]"
            style={{ boxShadow: '0 0 8px #ffb6d2' }}
          />
          <span
            className="absolute top-9 right-4 h-2 w-2 rounded-full bg-[#f9a8d4]"
            style={{ boxShadow: '0 0 8px #ff7ab2' }}
          />
        </div>

        {/* Middle tilted orbit with lilac planet & tiny stars */}
        <div
          aria-hidden="true"
          className="absolute inset-6 rounded-full border border-[#e9a3d6]/28 animate-orbit-spin-reverse"
        >
          <span
            className="absolute top-1/2 -right-2 -translate-y-1/2 h-3.5 w-3.5 rounded-full"
            style={{
              background:
                'radial-gradient(circle at 35% 35%, #f5d0fe, #b34eb8 75%, #4a1554)',
              boxShadow: '0 0 12px rgba(217, 134, 240, 0.65)',
            }}
          />
          <span
            className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-2.5 w-2.5 rounded-full"
            style={{
              background:
                'radial-gradient(circle at 35% 35%, #fff7fa, #f472b6 80%)',
              boxShadow: '0 0 10px rgba(255, 148, 198, 0.75)',
            }}
          />
        </div>

        {/* Inner sparkling ring */}
        <div
          aria-hidden="true"
          className="absolute inset-12 rounded-full border border-dashed border-[#ff9dc4]/32 animate-orbit-spin-slow"
        >
          <span
            className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-[#ffffff]"
            style={{ boxShadow: '0 0 10px #ff7ab2' }}
          />
        </div>

        {/* Glowing central pink heart */}
        <div className="relative flex items-center justify-center animate-heartbeat-glow">
          <div
            aria-hidden="true"
            className="absolute h-24 w-24 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 86, 152, 0.55) 0%, rgba(255, 86, 152, 0) 70%)',
            }}
          />
          <svg
            viewBox="0 0 24 24"
            className="relative h-16 w-16 sm:h-[74px] sm:w-[74px]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="galaxyHeartGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ff99c2" />
                <stop offset="50%" stopColor="#ff4e92" />
                <stop offset="100%" stopColor="#d92672" />
              </linearGradient>
            </defs>
            <path
              fill="url(#galaxyHeartGrad)"
              d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            />
          </svg>
        </div>
      </div>

      {/* Title and cycling loading messages */}
      <p className="mt-4 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#fff0f6]">
        Galaxy of Love
      </p>
      <p
        data-testid="loading-status-text"
        className="mt-2.5 text-sm sm:text-[15px] text-[#f4c6db]/90 transition-opacity duration-300"
      >
        {statusText}
      </p>

      {/* Subtle rose progress bar */}
      <div className="mt-6 h-1.5 w-52 sm:w-64 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#ff94c2] via-[#ff4e92] to-[#e83e83] transition-[width] duration-150 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </section>
  );
}
