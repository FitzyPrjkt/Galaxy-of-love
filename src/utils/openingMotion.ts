export interface RectBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export interface Point2D {
  left: number;
  top: number;
}

export interface StarSpec {
  id: number;
  xPct: number;
  yPct: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  opacity: number;
}

export interface HeartBurstParticle {
  id: number;
  dxPx: number;
  dyPx: number;
  scale: number;
  rotationDeg: number;
  delayMs: number;
  color: string;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rectsOverlapWithPadding(
  a: RectBox,
  b: RectBox,
  padding: number
): boolean {
  return !(
    a.left + a.width + padding < b.left ||
    a.left > b.left + b.width + padding ||
    a.top + a.height + padding < b.top ||
    a.top > b.top + b.height + padding
  );
}

/**
 * Clamps a floating button position strictly inside the visible viewport.
 */
export function clampPositionToViewport(
  pos: Point2D,
  buttonSize: { width: number; height: number },
  viewport: ViewportSize,
  margin = 18
): Point2D {
  const safeMarginX = Math.min(margin, Math.max(8, (viewport.width - buttonSize.width) / 4));
  const safeMarginY = Math.min(margin, Math.max(8, (viewport.height - buttonSize.height) / 4));
  const maxLeft = Math.max(safeMarginX, viewport.width - buttonSize.width - safeMarginX);
  const maxTop = Math.max(safeMarginY, viewport.height - buttonSize.height - safeMarginY);

  return {
    left: Math.min(maxLeft, Math.max(safeMarginX, pos.left)),
    top: Math.min(maxTop, Math.max(safeMarginY, pos.top)),
  };
}

/**
 * Picks an unpredictable, smooth destination inside the visible screen for the evasive NO button.
 * - Never leaves the visible viewport
 * - Always avoids overlapping the YES button (with generous clearance)
 * - Moves a meaningful distance away from the current position so repeat taps/clicks never hit it
 */
export function pickEvasiveNoPosition(
  viewport: ViewportSize,
  noSize: { width: number; height: number },
  yesRect: RectBox,
  currentPos: Point2D | null,
  rng: () => number = Math.random,
  margin = 20
): Point2D {
  const minX = margin;
  const minY = margin;
  const maxX = Math.max(minX, viewport.width - noSize.width - margin);
  const maxY = Math.max(minY, viewport.height - noSize.height - margin);
  const spanX = Math.max(0, maxX - minX);
  const spanY = Math.max(0, maxY - minY);

  const minJump = Math.min(140, Math.max(48, Math.hypot(spanX, spanY) * 0.28));
  const yesPadding = 28;

  let bestCandidate: Point2D | null = null;
  let bestScore = -Infinity;

  for (let attempt = 0; attempt < 36; attempt++) {
    const candidate: Point2D = {
      left: minX + rng() * spanX,
      top: minY + rng() * spanY,
    };

    const candidateRect: RectBox = {
      left: candidate.left,
      top: candidate.top,
      width: noSize.width,
      height: noSize.height,
    };

    const overlapsYes = rectsOverlapWithPadding(
      candidateRect,
      yesRect,
      yesPadding
    );
    const distFromCurrent = currentPos
      ? Math.hypot(
          candidate.left - currentPos.left,
          candidate.top - currentPos.top
        )
      : minJump + 1;

    if (!overlapsYes && distFromCurrent >= minJump) {
      return clampPositionToViewport(candidate, noSize, viewport, margin);
    }

    // Fallback scoring guarantees a clean non-overlapping spot even on tiny screens
    const score = (overlapsYes ? -1000 : 0) + distFromCurrent;
    if (score > bestScore) {
      bestScore = score;
      bestCandidate = candidate;
    }
  }

  return clampPositionToViewport(
    bestCandidate ?? { left: minX, top: minY },
    noSize,
    viewport,
    margin
  );
}

/**
 * Generates deterministic twinkling stars for the romantic question and loading screens.
 */
export function generateStarField(count: number, seed = 2026): StarSpec[] {
  const rng = mulberry32(seed);
  const stars: StarSpec[] = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      id: i,
      xPct: rng() * 100,
      yPct: rng() * 100,
      sizePx: 1.2 + rng() * 2.4,
      durationSec: 2.2 + rng() * 3.4,
      delaySec: rng() * 4,
      opacity: 0.35 + rng() * 0.6,
    });
  }
  return stars;
}

/**
 * Generates joyful radial heart burst particles when the user clicks YES.
 */
export function generateHeartBurst(
  count = 24,
  seed = 777
): HeartBurstParticle[] {
  const rng = mulberry32(seed);
  const palette = ['#ff4e92', '#ff85b3', '#e83e83', '#ffd1e3', '#f472b6'];
  const particles: HeartBurstParticle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const distance = 90 + rng() * 185;
    particles.push({
      id: i,
      dxPx: Math.cos(angle) * distance,
      dyPx: Math.sin(angle) * distance - 55 - rng() * 45,
      scale: 0.65 + rng() * 0.75,
      rotationDeg: (rng() - 0.5) * 60,
      delayMs: Math.round(rng() * 120),
      color: palette[i % palette.length],
    });
  }
  return particles;
}

/**
 * Determines when the romantic loading screen should transition to the question screen.
 * Plays smoothly for minDurationMs (~4.2s) and waits if the underlying 3D scene is not ready yet.
 */
export function shouldAdvanceFromLoading(
  elapsedMs: number,
  homepageReady: boolean,
  minDurationMs = 4200,
  maxWaitMs = 7000
): boolean {
  if (elapsedMs >= maxWaitMs) return true;
  return elapsedMs >= minDurationMs && homepageReady;
}
