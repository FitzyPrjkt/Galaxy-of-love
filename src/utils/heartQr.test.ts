import test from 'node:test';
import assert from 'node:assert/strict';
import jsQR from 'jsqr';
import {
  DEFAULT_SHARED_APP_URL,
  HEART_QR_BG_COLOR,
  HEART_QR_PRIMARY_COLOR,
  computeHeartQrLayout,
  createHeartQrMatrix,
  isFinderModule,
  resolveDefaultShareUrl,
  validateQrPayload,
  validateShareUrl,
} from './heartQr';

function rasterizeUnifiedHeartQr(
  payload: string,
  dim = 640,
  tiltDeg = 0,
  applyCameraBlur = false
): Uint8ClampedArray {
  const matrix = createHeartQrMatrix(payload);
  const layout = computeHeartQrLayout(matrix);
  const { size: n, bounds } = layout;

  const data = new Uint8ClampedArray(dim * dim * 4);
  for (let i = 0; i < data.length; i += 4) {
    // #FFF9FC
    data[i] = 255;
    data[i + 1] = 249;
    data[i + 2] = 252;
    data[i + 3] = 255;
  }

  const margin = dim * 0.08;
  const avail = dim - margin * 2;
  const mod = Math.min(avail / bounds.width, avail / bounds.height);
  const rad = ((45 + tiltDeg) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const bboxCenterX = (bounds.minX + bounds.maxX) / 2;
  const bboxCenterY = (bounds.minY + bounds.maxY) / 2;
  const cx = dim * 0.5 - (bboxCenterX * Math.cos((tiltDeg * Math.PI) / 180) - bboxCenterY * Math.sin((tiltDeg * Math.PI) / 180)) * mod;
  const cy = dim * 0.5 - (bboxCenterX * Math.sin((tiltDeg * Math.PI) / 180) + bboxCenterY * Math.cos((tiltDeg * Math.PI) / 180)) * mod;

  const drawCell = (r: number, c: number, halfRatio: number) => {
    const du = c + 0.5 - n / 2;
    const dv = r + 0.5 - n / 2;
    const x = cx + (du * cos - dv * sin) * mod;
    const y = cy + (du * sin + dv * cos) * mod;
    const half = mod * halfRatio;

    const minX = Math.max(0, Math.floor(x - mod * 0.8));
    const maxX = Math.min(dim - 1, Math.ceil(x + mod * 0.8));
    const minY = Math.max(0, Math.floor(y - mod * 0.8));
    const maxY = Math.min(dim - 1, Math.ceil(y + mod * 0.8));

    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const lx = px - x;
        const ly = py - y;
        if (
          Math.abs(lx * cos + ly * sin) <= half &&
          Math.abs(-lx * sin + ly * cos) <= half
        ) {
          const idx = (py * dim + px) * 4;
          // Single consistent #E83E83
          data[idx] = 232;
          data[idx + 1] = 62;
          data[idx + 2] = 131;
          data[idx + 3] = 255;
        }
      }
    }
  };

  for (const cell of layout.cells) {
    const isF = cell.role === 'finder' || cell.role === 'finder-core';
    drawCell(cell.row, cell.col, isF ? 0.505 : 0.46);
  }

  if (!applyCameraBlur) {
    return data;
  }

  const blur = new Uint8ClampedArray(data.length);
  for (let y = 0; y < dim; y++) {
    for (let x = 0; x < dim; x++) {
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const yy = y + dy;
          const xx = x + dx;
          if (yy >= 0 && yy < dim && xx >= 0 && xx < dim) {
            const idx = (yy * dim + xx) * 4;
            sum += 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
            count++;
          }
        }
      }
      const g = Math.round(sum / count);
      const outIdx = (y * dim + x) * 4;
      blur[outIdx] = g;
      blur[outIdx + 1] = g;
      blur[outIdx + 2] = g;
      blur[outIdx + 3] = 255;
    }
  }
  return blur;
}

test('palette constants use requested #E83E83 and #FFF9FC', () => {
  assert.equal(HEART_QR_PRIMARY_COLOR, '#E83E83');
  assert.equal(HEART_QR_BG_COLOR, '#FFF9FC');
});

test('resolveDefaultShareUrl prefers public shared URL on localhost and ais-dev hosts', () => {
  assert.equal(
    resolveDefaultShareUrl({
      hostname: 'localhost',
      origin: 'http://localhost:3000',
      pathname: '/',
    }),
    DEFAULT_SHARED_APP_URL
  );
  assert.equal(
    resolveDefaultShareUrl({
      hostname: 'ais-dev-abc123.run.app',
      origin: 'https://ais-dev-abc123.run.app',
      pathname: '/',
    }),
    DEFAULT_SHARED_APP_URL
  );
  assert.equal(
    resolveDefaultShareUrl({
      hostname: 'my-gift.vercel.app',
      origin: 'https://my-gift.vercel.app',
      pathname: '/studio',
    }),
    'https://my-gift.vercel.app'
  );
});

test('validateQrPayload supports URLs and custom messages and blocks unsafe schemes', () => {
  assert.equal(validateQrPayload('https://example.com').valid, true);
  assert.equal(validateQrPayload('Forever yours').valid, true);
  assert.equal(validateQrPayload('').valid, false);
  assert.equal(validateQrPayload('javascript:alert(1)').valid, false);
  assert.equal(validateQrPayload('data:text/html,hi').valid, false);
  assert.equal(validateShareUrl('https://example.com').valid, true);
});

test('computeHeartQrLayout preserves 100% of core matrix and finder patterns symmetrically', () => {
  const matrix = createHeartQrMatrix(DEFAULT_SHARED_APP_URL);
  const layout = computeHeartQrLayout(matrix);

  let expectedCore = 0;
  let actualCore = 0;
  let finderCount = 0;

  for (let r = 0; r < matrix.size; r++) {
    for (let c = 0; c < matrix.size; c++) {
      if (matrix.isDark(r, c)) {
        expectedCore++;
        assert.equal(layout.isCoreDark(r, c), true);
        if (isFinderModule(r, c, matrix.size)) finderCount++;
      }
    }
  }

  for (const cell of layout.cells) {
    if (cell.isPrimaryData) actualCore++;
  }

  assert.equal(actualCore, expectedCore);
  assert.equal(finderCount, 3 * 33);
  assert.ok(Math.abs(Math.abs(layout.bounds.minX) - Math.abs(layout.bounds.maxX)) < 1e-6);
});

test('single-color #E83E83 unified heart QR decodes cleanly via jsQR across payloads, tilts, and camera blur', () => {
  const payloads = [
    'Forever yours, my love',
    'https://example.com/love',
    DEFAULT_SHARED_APP_URL,
    'No matter how much I say I love you, I always love you more than that.',
  ];
  const tilts = [-15, 0, 15];

  for (const payload of payloads) {
    for (const tilt of tilts) {
      const sharp = rasterizeUnifiedHeartQr(payload, 640, tilt, false);
      const sharpRes = jsQR(sharp, 640, 640);
      assert.ok(
        sharpRes && sharpRes.data === payload,
        `Failed sharp decode for "${payload}" at tilt ${tilt}°`
      );

      const blurred = rasterizeUnifiedHeartQr(payload, 640, tilt, true);
      const blurRes = jsQR(blurred, 640, 640);
      assert.ok(
        blurRes && blurRes.data === payload,
        `Failed blurred grayscale decode for "${payload}" at tilt ${tilt}°`
      );
    }
  }
});
