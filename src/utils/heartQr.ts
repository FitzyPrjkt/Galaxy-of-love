import QRCode from 'qrcode';
import {
  DEFAULT_SHARED_APP_URL,
  resolvePublicBaseUrl,
  type LocationLike,
} from './povLinks';

export { DEFAULT_SHARED_APP_URL };

/** Single consistent primary color for all QR modules and finder patterns */
export const HEART_QR_PRIMARY_COLOR = '#E83E83';
/** Soft ivory background for crisp contrast and generous quiet zone */
export const HEART_QR_BG_COLOR = '#FFF9FC';

/**
 * Resolves the best scannable public Partner POV URL for the QR code.
 * Strips /studio so partners never land in Creator Studio, and avoids
 * encoding localhost or private dev-session URLs when sharing with a phone.
 */
export function resolveDefaultShareUrl(currentLocation?: LocationLike): string {
  return resolvePublicBaseUrl(currentLocation);
}

export interface PayloadValidationResult {
  valid: boolean;
  value: string;
  isUrl: boolean;
  error?: string;
  warning?: string;
}

/**
 * Validates any URL or custom text message intended to be encoded in the Heart QR.
 * Blocks empty strings and unsafe executable URI schemes (e.g., javascript:, data:).
 */
export function validateQrPayload(input: string): PayloadValidationResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      valid: false,
      value: '',
      isUrl: false,
      error: 'Please enter a URL or custom message.',
    };
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:')
  ) {
    return {
      valid: false,
      value: '',
      isUrl: false,
      error: 'Unsafe link scheme is not allowed.',
    };
  }

  let isUrl = false;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      isUrl = parsed.protocol === 'https:' || parsed.protocol === 'http:';
      if (!isUrl) {
        return {
          valid: false,
          value: '',
          isUrl: false,
          error: 'Link must start with https:// or http://',
        };
      }
    } catch {
      return {
        valid: false,
        value: '',
        isUrl: false,
        error:
          'Please enter a valid URL or remove the https:// prefix for plain text.',
      };
    }
  }

  if (trimmed.length > 400) {
    return {
      valid: false,
      value: '',
      isUrl: false,
      error:
        'Message is too long for reliable smartphone scanning (max 400 characters).',
    };
  }

  const warning =
    trimmed.length > 160
      ? 'Longer messages create denser modules. Test with your phone camera before printing.'
      : undefined;

  return { valid: true, value: trimmed, isUrl, warning };
}

/**
 * Strict URL-only validator kept for backwards compatibility.
 */
export function validateShareUrl(input: string): {
  valid: boolean;
  url: string;
  error?: string;
} {
  const trimmed = input.trim();
  if (!trimmed) {
    return { valid: false, url: '', error: 'Please enter a website link.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        valid: false,
        url: '',
        error: 'Link must start with https:// or http://',
      };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return {
      valid: false,
      url: '',
      error: 'Please enter a valid link (for example https://example.com).',
    };
  }
}

export interface QrMatrixData {
  size: number;
  isDark: (row: number, col: number) => boolean;
}

/**
 * Creates a real ISO/IEC 18004 QR matrix using Error Correction Level H (30% redundancy).
 */
export function createHeartQrMatrix(payload: string): QrMatrixData {
  const qr = QRCode.create(payload, { errorCorrectionLevel: 'H' });
  const size = qr.modules.size;
  return {
    size,
    isDark: (row: number, col: number) => {
      if (row < 0 || col < 0 || row >= size || col >= size) return false;
      return Boolean(qr.modules.get(row, col));
    },
  };
}

/**
 * Checks whether (row, col) belongs to one of the 3 mandatory 7x7 QR finder patterns.
 */
export function isFinderModule(row: number, col: number, size: number): boolean {
  const inTopLeft = row >= 0 && row < 7 && col >= 0 && col < 7;
  const inTopRight = row >= 0 && row < 7 && col >= size - 7 && col < size;
  const inBottomLeft = row >= size - 7 && row < size && col >= 0 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

/**
 * Checks whether (row, col) belongs to the 3x3 inner eye of a finder pattern.
 */
export function isFinderCoreModule(
  row: number,
  col: number,
  size: number
): boolean {
  const inTL = row >= 2 && row <= 4 && col >= 2 && col <= 4;
  const inTR = row >= 2 && row <= 4 && col >= size - 5 && col <= size - 3;
  const inBL = row >= size - 5 && row <= size - 3 && col >= 2 && col <= 4;
  return inTL || inTR || inBL;
}

export type HeartQrCellRole = 'core' | 'finder' | 'finder-core' | 'extension';

export interface HeartQrCell {
  row: number;
  col: number;
  role: HeartQrCellRole;
  /** True for the real QR matrix modules; false for seamless non-finder contour cells */
  isPrimaryData: boolean;
}

export interface HeartQrLayout {
  size: number;
  cells: HeartQrCell[];
  isCoreDark: (row: number, col: number) => boolean;
  /** Exact bounding box in heart-upright rotated module-unit space */
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    width: number;
    height: number;
  };
}

const SQRT1_2 = Math.SQRT1_2;

/**
 * Checks whether an exterior coordinate lies within the mandatory 1-module
 * quiet separator directly hugging any of the 3 real 7x7 finder patterns.
 * Non-finder edges connect seamlessly (gap = 0) so there is no diamond seam.
 */
function isInFinderHalo(
  row: number,
  col: number,
  n: number,
  pad = 1
): boolean {
  if (row >= 0 && row < n && col >= 0 && col < n) return false;
  const finders: [number, number, number, number][] = [
    [0, 6, 0, 6],
    [0, 6, n - 7, n - 1],
    [n - 7, n - 1, 0, 6],
  ];
  for (const [r0, r1, c0, c1] of finders) {
    if (
      row >= r0 - pad &&
      row <= r1 + pad &&
      col >= c0 - pad &&
      col <= c1 + pad
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Builds ONE unified, single-color (#E83E83) heart-shaped QR layout from a real Level-H matrix.
 *
 * Key engineering:
 * - Zero color split: every module (including all 3 finder patterns) uses #E83E83.
 * - Zero full-edge diamond seam: exterior heart-contour modules attach with gap = 0
 *   along all non-finder edges, leaving only the minimal 1-module quiet separator around
 *   the 3 mandatory 7x7 finder patterns so scanners lock on immediately.
 * - Zero random decorative dots or ghost finder squares: contour cells are deterministically
 *   sampled strictly from non-finder interior data modules of the real encoded QR matrix.
 */
export function computeHeartQrLayout(matrix: QrMatrixData): HeartQrLayout {
  const n = matrix.size;
  const radLobe = n / 2;
  const cells: HeartQrCell[] = [];

  const isCoreDark = (r: number, c: number) =>
    r >= 0 && r < n && c >= 0 && c < n && matrix.isDark(r, c);

  // Strictly exclude finder patterns + 1-module separator when sampling data cells
  const isSafeSource = (sr: number, sc: number) =>
    sr >= 0 &&
    sr < n &&
    sc >= 0 &&
    sc < n &&
    !isFinderModule(sr, sc, n) &&
    !(sr < 8 && sc < 8) &&
    !(sr < 8 && sc >= n - 8) &&
    !(sr >= n - 8 && sc < 8);

  const sampleDataOnlyDark = (rSeed: number, cSeed: number): boolean => {
    const innerSpan = Math.max(1, n - 16);
    const baseR = 8 + (((rSeed % innerSpan) + innerSpan) % innerSpan);
    const baseC = 8 + (((cSeed % innerSpan) + innerSpan) % innerSpan);
    if (isSafeSource(baseR, baseC)) {
      return matrix.isDark(baseR, baseC);
    }
    const fallbackR = ((rSeed % n) + n) % n;
    const fallbackC = ((cSeed % n) + n) % n;
    return isSafeSource(fallbackR, fallbackC) && matrix.isDark(fallbackR, fallbackC);
  };

  // 1. Add 100% of the real untouched QR matrix modules
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!matrix.isDark(r, c)) continue;
      let role: HeartQrCellRole = 'core';
      if (isFinderCoreModule(r, c, n)) {
        role = 'finder-core';
      } else if (isFinderModule(r, c, n)) {
        role = 'finder';
      }
      cells.push({ row: r, col: c, role, isPrimaryData: true });
    }
  }

  // 2. Seamless upper-right curve (r < 0, 0 <= c < n), gap = 0 except 1-module finder halo
  for (let r = -Math.ceil(radLobe); r < 0; r++) {
    for (let c = 0; c < n; c++) {
      const dc = c + 0.5 - n / 2;
      const dr = r + 0.5;
      if (dc * dc + dr * dr <= radLobe * radLobe) {
        if (isInFinderHalo(r, c, n, 1)) continue;
        if (sampleDataOnlyDark(-r - 1, c)) {
          cells.push({ row: r, col: c, role: 'extension', isPrimaryData: false });
        }
      }
    }
  }

  // 3. Seamless upper-left curve (c < 0, 0 <= r < n), gap = 0 except 1-module finder halo
  for (let c = -Math.ceil(radLobe); c < 0; c++) {
    for (let r = 0; r < n; r++) {
      const dr = r + 0.5 - n / 2;
      const dc = c + 0.5;
      if (dc * dc + dr * dr <= radLobe * radLobe) {
        if (isInFinderHalo(r, c, n, 1)) continue;
        if (sampleDataOnlyDark(r, -c - 1)) {
          cells.push({ row: r, col: c, role: 'extension', isPrimaryData: false });
        }
      }
    }
  }

  // Exact symmetrical bounding envelope in heart-upright rotated space
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const includePoint = (u: number, v: number) => {
    const x = u * SQRT1_2 - v * SQRT1_2;
    const y = u * SQRT1_2 + v * SQRT1_2;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };

  const h = n / 2;
  includePoint(-h, -h);
  includePoint(h, -h);
  includePoint(h, h);
  includePoint(-h, h);

  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI;
    includePoint(Math.cos(angle) * radLobe, -h - Math.sin(angle) * radLobe);
    includePoint(-h - Math.sin(angle) * radLobe, Math.cos(angle) * radLobe);
  }

  return {
    size: n,
    cells,
    isCoreDark,
    bounds: {
      minX,
      maxX,
      minY,
      maxY,
      width: maxX - minX,
      height: maxY - minY,
    },
  };
}

export interface HeartQrDrawOptions {
  /** Whether to draw minimal caption safely outside the white quiet zone on PNG export */
  posterMode?: boolean;
  /** Title text rendered only in posterMode */
  title?: string;
  /** Subtitle text rendered only in posterMode */
  subtitle?: string;
}

/**
 * Renders ONE unified, single-color (#E83E83) rose-pink heart made entirely
 * from consistent rounded QR modules centered on soft ivory (#FFF9FC).
 *
 * - No gradients
 * - No color splitting between lobes and center
 * - No random decorative dots
 * - No additional hearts inside the QR
 * - All 3 finder patterns in the exact same primary color (#E83E83)
 */
export function drawHeartQrToCanvas(
  canvas: HTMLCanvasElement,
  payload: string,
  options: HeartQrDrawOptions = {}
): HeartQrLayout | null {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  const W = canvas.width;
  const H = canvas.height;
  const matrix = createHeartQrMatrix(payload);
  const layout = computeHeartQrLayout(matrix);
  const { size: n, bounds } = layout;

  // Clean soft ivory background (#FFF9FC) with generous outer quiet zone
  ctx.fillStyle = HEART_QR_BG_COLOR;
  ctx.fillRect(0, 0, W, H);

  const topReserve = options.posterMode ? H * 0.115 : H * 0.08;
  const bottomReserve = options.posterMode ? H * 0.115 : H * 0.08;
  const sideReserve = options.posterMode ? W * 0.095 : W * 0.08;

  const availW = W - sideReserve * 2;
  const availH = H - topReserve - bottomReserve;
  const mod = Math.min(availW / bounds.width, availH / bounds.height);

  const bboxCenterX = (bounds.minX + bounds.maxX) / 2;
  const bboxCenterY = (bounds.minY + bounds.maxY) / 2;
  const targetCenterX = W / 2;
  const targetCenterY = topReserve + availH / 2;

  const originX = targetCenterX - bboxCenterX * mod;
  const originY = targetCenterY - bboxCenterY * mod;

  ctx.save();
  ctx.translate(originX, originY);
  ctx.rotate(Math.PI / 4);

  const halfN = n / 2;

  // Uniform sizing and corner radius across every single non-finder QR module
  const moduleSize = mod * 0.92;
  const moduleInset = (mod - moduleSize) / 2;
  const moduleRadius = moduleSize * 0.34;

  // ONE single consistent primary color (#E83E83) for the entire heart
  ctx.fillStyle = HEART_QR_PRIMARY_COLOR;

  for (const cell of layout.cells) {
    if (cell.role === 'finder' || cell.role === 'finder-core') continue;
    const x = (cell.col - halfN) * mod + moduleInset;
    const y = (cell.row - halfN) * mod + moduleInset;
    ctx.beginPath();
    ctx.roundRect(x, y, moduleSize, moduleSize, moduleRadius);
    ctx.fill();
  }

  // All 3 mandatory 7x7 finder patterns in the exact same primary color (#E83E83)
  const drawFinder = (startRow: number, startCol: number) => {
    const fx = (startCol - halfN) * mod;
    const fy = (startRow - halfN) * mod;
    const outer = mod * 7;
    const ring = mod * 5;
    const core = mod * 3;

    ctx.fillStyle = HEART_QR_PRIMARY_COLOR;
    ctx.beginPath();
    ctx.roundRect(fx, fy, outer, outer, mod * 1.15);
    ctx.fill();

    ctx.fillStyle = HEART_QR_BG_COLOR;
    ctx.beginPath();
    ctx.roundRect(fx + mod, fy + mod, ring, ring, mod * 0.85);
    ctx.fill();

    ctx.fillStyle = HEART_QR_PRIMARY_COLOR;
    ctx.beginPath();
    ctx.roundRect(fx + mod * 2, fy + mod * 2, core, core, mod * 0.65);
    ctx.fill();
  };

  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  ctx.restore();

  // Optional clean minimal caption safely outside the quiet zone on PNG export
  if (options.posterMode) {
    ctx.textAlign = 'center';
    ctx.fillStyle = HEART_QR_PRIMARY_COLOR;
    ctx.font = `600 ${Math.round(W * 0.039)}px "Playfair Display", Georgia, serif`;
    ctx.fillText(
      options.title || 'A Galaxy of Love for You',
      W * 0.5,
      H * 0.068
    );

    ctx.font = `500 ${Math.round(W * 0.022)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(
      options.subtitle || 'Scan this heart QR code with your phone camera',
      W * 0.5,
      H * 0.946
    );
  }

  return layout;
}
