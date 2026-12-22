import type {
  CameraPreset,
  CameraPresetId,
  GalaxyGiftConfig,
  IllustrationKey,
  MemoryCardData,
} from '../types';
import { CAMERA_PRESETS, DEFAULT_GALAXY_CONFIG } from '../data/defaultContent';

/**
 * Deterministic PRNG (Mulberry32) so particle fields, stars, and tests stay reproducible.
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface HeartPointCloud {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  phases: Float32Array;
}

/**
 * Evaluates a classic 2D parametric heart curve in [-16..16] x [-17..13].
 */
export function sampleHeartCurve(t: number): { x: number; y: number } {
  const sinT = Math.sin(t);
  const x = 16 * sinT * sinT * sinT;
  const y =
    13 * Math.cos(t) -
    5 * Math.cos(2 * t) -
    2 * Math.cos(3 * t) -
    Math.cos(4 * t);
  return { x, y };
}

/**
 * Generates a luminous volumetric 3D heart point cloud centered around (0, centerY, 0).
 * Combines a crisp glowing outline shell, soft interior fill, and wispy edge sparkles.
 */
export function generateHeartPointCloud(
  count: number,
  options: {
    scale?: number;
    centerY?: number;
    depth?: number;
    seed?: number;
  } = {}
): HeartPointCloud {
  const scale = options.scale ?? 0.245;
  const centerY = options.centerY ?? 4.35;
  const depth = options.depth ?? 1.55;
  const rng = createSeededRng(options.seed ?? 20260214);

  const safeCount = Math.max(0, Math.floor(count));
  const positions = new Float32Array(safeCount * 3);
  const colors = new Float32Array(safeCount * 3);
  const sizes = new Float32Array(safeCount);
  const phases = new Float32Array(safeCount);

  for (let i = 0; i < safeCount; i++) {
    const t = rng() * Math.PI * 2;
    const base = sampleHeartCurve(t);

    // Layer mix: 58% bright luminous rim, 28% soft volumetric body, 14% outer halo dust
    const roll = rng();
    let radial = 1;
    let zSpread = depth;
    let brightness = 1;

    if (roll < 0.58) {
      radial = 0.88 + Math.pow(rng(), 0.7) * 0.14;
      zSpread = depth * 0.45;
      brightness = 0.92 + rng() * 0.28;
    } else if (roll < 0.86) {
      radial = 0.22 + Math.pow(rng(), 0.55) * 0.72;
      zSpread = depth * (1.0 - radial * 0.45);
      brightness = 0.55 + rng() * 0.35;
    } else {
      radial = 0.95 + rng() * 0.22;
      zSpread = depth * 0.95;
      brightness = 0.45 + rng() * 0.35;
    }

    const x = base.x * radial * scale;
    const y = (base.y + 1.8) * radial * scale + centerY;
    // Bulge smoothly in Z toward the heart interior while tapering toward the tip
    const zEnvelope = Math.sin(Math.min(1, Math.max(0, radial)) * Math.PI);
    const z = (rng() - 0.5) * 2 * zSpread * (0.45 + 0.55 * zEnvelope);

    const idx = i * 3;
    positions[idx] = x;
    positions[idx + 1] = y;
    positions[idx + 2] = z;

    // Color blend between hot rose magenta, blush pink, and sparkling warm white core
    const colorRoll = rng();
    let r = 1.0;
    let g = 0.36;
    let b = 0.68;

    if (colorRoll > 0.82) {
      // Crisp white-rose sparkle
      r = 1.0;
      g = 0.88 + rng() * 0.12;
      b = 0.94 + rng() * 0.06;
    } else if (colorRoll > 0.52) {
      // Soft sakura pink
      r = 1.0;
      g = 0.46 + rng() * 0.24;
      b = 0.72 + rng() * 0.2;
    } else {
      // Deep luminous magenta-rose
      r = 0.95 + rng() * 0.05;
      g = 0.14 + rng() * 0.22;
      b = 0.48 + rng() * 0.26;
    }

    colors[idx] = Math.min(1, r * brightness);
    colors[idx + 1] = Math.min(1, g * brightness);
    colors[idx + 2] = Math.min(1, b * brightness);

    sizes[i] = roll < 0.58 ? 1.15 + rng() * 1.45 : 0.7 + rng() * 1.25;
    phases[i] = rng() * Math.PI * 2;
  }

  return { positions, colors, sizes, phases };
}

export interface SpiralParticleCloud {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
}

/**
 * Generates a swirling multi-arm spiral galaxy accretion disk around the event horizon.
 */
export function generateAccretionSpiralCloud(
  count: number,
  options: {
    innerRadius?: number;
    outerRadius?: number;
    arms?: number;
    spin?: number;
    seed?: number;
  } = {}
): SpiralParticleCloud {
  const innerRadius = options.innerRadius ?? 1.55;
  const outerRadius = options.outerRadius ?? 13.5;
  const arms = options.arms ?? 5;
  const spin = options.spin ?? 1.35;
  const rng = createSeededRng(options.seed ?? 91827364);

  const safeCount = Math.max(0, Math.floor(count));
  const positions = new Float32Array(safeCount * 3);
  const colors = new Float32Array(safeCount * 3);
  const sizes = new Float32Array(safeCount);

  for (let i = 0; i < safeCount; i++) {
    const t = Math.pow(rng(), 1.35);
    const radius = innerRadius + t * (outerRadius - innerRadius);
    const armIndex = i % arms;
    const baseAngle = (armIndex / arms) * Math.PI * 2;
    const spiralAngle = radius * spin * 0.42;
    const scatter = (rng() - 0.5) * (0.35 + t * 0.85);
    const angle = baseAngle + spiralAngle + scatter;

    const radialJitter = (rng() - 0.5) * (0.28 + t * 0.9);
    const rFinal = Math.max(innerRadius * 0.92, radius + radialJitter);
    const x = Math.cos(angle) * rFinal;
    const z = Math.sin(angle) * rFinal;
    // Slight funnel thickening outward
    const y = (rng() - 0.5) * (0.14 + t * 0.95);

    const idx = i * 3;
    positions[idx] = x;
    positions[idx + 1] = y;
    positions[idx + 2] = z;

    // Hot white-pink inner rim -> vibrant magenta mid -> soft violet-rose edge
    let cr: number;
    let cg: number;
    let cb: number;
    if (t < 0.25) {
      const k = t / 0.25;
      cr = 1.0;
      cg = 0.92 - k * 0.42;
      cb = 0.96 - k * 0.2;
    } else if (t < 0.65) {
      const k = (t - 0.25) / 0.4;
      cr = 1.0 - k * 0.14;
      cg = 0.5 - k * 0.3;
      cb = 0.76 - k * 0.12;
    } else {
      const k = (t - 0.65) / 0.35;
      cr = 0.86 - k * 0.34;
      cg = 0.2 - k * 0.08;
      cb = 0.64 - k * 0.14;
    }

    colors[idx] = Math.max(0, Math.min(1, cr));
    colors[idx + 1] = Math.max(0, Math.min(1, cg));
    colors[idx + 2] = Math.max(0, Math.min(1, cb));

    sizes[i] = (1.1 - t * 0.55) * (0.65 + rng() * 1.15);
  }

  return { positions, colors, sizes };
}

/**
 * Computes a wrapped 3D orbital point on a tilted ellipse.
 */
export function computeOrbitPosition(
  angle: number,
  radius: number,
  yOffset = 0,
  eccentricity = 1
): { x: number; y: number; z: number } {
  const safeRadius = Math.max(0, radius);
  return {
    x: Math.cos(angle) * safeRadius,
    y: yOffset,
    z: Math.sin(angle) * safeRadius * eccentricity,
  };
}

/**
 * Normalizes any angle in radians to [0, 2π).
 */
export function wrapAngle(angle: number): number {
  const twoPi = Math.PI * 2;
  const mod = angle % twoPi;
  return mod < 0 ? mod + twoPi : mod;
}

/**
 * Resolves a camera preset by ID with fallback to the default hero angle.
 */
export function getCameraPreset(id: CameraPresetId): CameraPreset {
  return CAMERA_PRESETS.find((preset) => preset.id === id) ?? CAMERA_PRESETS[0];
}

const VALID_ILLUSTRATIONS: IllustrationKey[] = [
  'embrace',
  'moonlight',
  'eternity',
  'umbrella',
  'lanterns',
  'promise',
];

function isValidIllustration(value: unknown): value is IllustrationKey {
  return typeof value === 'string' && VALID_ILLUSTRATIONS.includes(value as IllustrationKey);
}

/**
 * Validates and sanitizes persisted configuration loaded from localStorage.
 */
export function sanitizeGalaxyConfig(raw: unknown): GalaxyGiftConfig {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_GALAXY_CONFIG;
  }

  const candidate = raw as Partial<GalaxyGiftConfig>;
  const introTitle =
    typeof candidate.introTitle === 'string' && candidate.introTitle.trim()
      ? candidate.introTitle.trim().slice(0, 60)
      : DEFAULT_GALAXY_CONFIG.introTitle;
  const introSubtitle =
    typeof candidate.introSubtitle === 'string' && candidate.introSubtitle.trim()
      ? candidate.introSubtitle.trim().slice(0, 80)
      : DEFAULT_GALAXY_CONFIG.introSubtitle;
  const enterButtonText =
    typeof candidate.enterButtonText === 'string' && candidate.enterButtonText.trim()
      ? candidate.enterButtonText.trim().slice(0, 40)
      : DEFAULT_GALAXY_CONFIG.enterButtonText;
  const partnerName =
    typeof candidate.partnerName === 'string' && candidate.partnerName.trim()
      ? candidate.partnerName.trim().slice(0, 40)
      : DEFAULT_GALAXY_CONFIG.partnerName;

  const orbitPhrases = Array.isArray(candidate.orbitPhrases)
    ? candidate.orbitPhrases
        .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
        .map((p) => p.trim().slice(0, 32))
        .slice(0, 24)
    : DEFAULT_GALAXY_CONFIG.orbitPhrases;

  const safePhrases =
    orbitPhrases.length > 0 ? orbitPhrases : DEFAULT_GALAXY_CONFIG.orbitPhrases;

  let memories: MemoryCardData[] = DEFAULT_GALAXY_CONFIG.memories;
  if (Array.isArray(candidate.memories) && candidate.memories.length > 0) {
    memories = DEFAULT_GALAXY_CONFIG.memories.map((fallback, index) => {
      const item = candidate.memories?.[index];
      if (!item || typeof item !== 'object') return fallback;
      const customImageUrl =
        typeof item.customImageUrl === 'string' &&
        (item.customImageUrl.startsWith('data:image/') ||
          item.customImageUrl.startsWith('https://'))
          ? item.customImageUrl
          : undefined;
      return {
        id: typeof item.id === 'string' && item.id.trim() ? item.id : fallback.id,
        title:
          typeof item.title === 'string' && item.title.trim()
            ? item.title.trim().slice(0, 48)
            : fallback.title,
        message:
          typeof item.message === 'string' && item.message.trim()
            ? item.message.trim().slice(0, 320)
            : fallback.message,
        englishQuote:
          typeof item.englishQuote === 'string' && item.englishQuote.trim()
            ? item.englishQuote.trim().slice(0, 260)
            : fallback.englishQuote,
        illustration: isValidIllustration(item.illustration)
          ? item.illustration
          : fallback.illustration,
        customImageUrl,
      };
    });
  }

  return {
    introTitle,
    introSubtitle,
    enterButtonText,
    partnerName,
    orbitPhrases: safePhrases,
    memories,
  };
}

/**
 * Parses a comma/newline separated string of romantic phrases cleanly.
 */
export function parseOrbitPhrases(input: string): string[] {
  return input
    .split(/\r?\n|,/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => line.slice(0, 32))
    .slice(0, 24);
}
