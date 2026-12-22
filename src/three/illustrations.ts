import * as THREE from 'three';
import type { IllustrationKey } from '../types';

function drawHeartPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number
) {
  ctx.beginPath();
  const topCurveHeight = size * 0.3;
  ctx.moveTo(cx, cy + topCurveHeight);
  ctx.bezierCurveTo(cx, cy, cx - size, cy, cx - size, cy + topCurveHeight);
  ctx.bezierCurveTo(
    cx - size,
    cy + (size + topCurveHeight) / 2,
    cx,
    cy + (size + topCurveHeight) * 0.78,
    cx,
    cy + size * 1.15
  );
  ctx.bezierCurveTo(
    cx,
    cy + (size + topCurveHeight) * 0.78,
    cx + size,
    cy + (size + topCurveHeight) / 2,
    cx + size,
    cy + topCurveHeight
  );
  ctx.bezierCurveTo(cx + size, cy, cx, cy, cx, cy + topCurveHeight);
  ctx.closePath();
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

function drawStarfieldBackdrop(
  ctx: CanvasRenderingContext2D,
  size: number,
  seed: number,
  tint: string
) {
  ctx.fillStyle = '#120814';
  ctx.fillRect(0, 0, size, size);

  const glow = ctx.createRadialGradient(
    size * 0.5,
    size * 0.44,
    size * 0.05,
    size * 0.5,
    size * 0.5,
    size * 0.58
  );
  glow.addColorStop(0, tint);
  glow.addColorStop(0.55, 'rgba(65, 22, 48, 0.5)');
  glow.addColorStop(1, 'rgba(10, 4, 14, 1)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < 48; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 0.8 + rand() * 2.1;
    ctx.fillStyle = `rgba(255, 235, 245, ${0.25 + rand() * 0.65})`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCuteBear(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  furColor: string,
  earInner: string,
  tilt: number,
  bowColor?: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  // Ears
  ctx.fillStyle = furColor;
  ctx.beginPath();
  ctx.arc(-44, -48, 22, 0, Math.PI * 2);
  ctx.arc(44, -48, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = earInner;
  ctx.beginPath();
  ctx.arc(-44, -48, 12, 0, Math.PI * 2);
  ctx.arc(44, -48, 12, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = furColor;
  ctx.beginPath();
  ctx.ellipse(0, 58, 56, 54, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.beginPath();
  ctx.ellipse(0, -10, 60, 52, 0, 0, Math.PI * 2);
  ctx.fill();

  // Muzzle
  ctx.fillStyle = '#fff5f0';
  ctx.beginPath();
  ctx.ellipse(0, 6, 23, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Happy closed eyes
  ctx.strokeStyle = '#3b242c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-22, -10, 8, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(22, -10, 8, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // Blush
  ctx.fillStyle = 'rgba(255, 118, 160, 0.52)';
  ctx.beginPath();
  ctx.ellipse(-34, 4, 11, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(34, 4, 11, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Nose & tiny smile
  ctx.fillStyle = '#4a2c33';
  ctx.beginPath();
  ctx.ellipse(0, -1, 6, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#4a2c33';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(-5, 6, 5, 0.1, Math.PI * 0.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(5, 6, 5, Math.PI * 0.15, Math.PI * 0.9);
  ctx.stroke();

  if (bowColor) {
    ctx.fillStyle = bowColor;
    ctx.beginPath();
    ctx.ellipse(32, -48, 14, 9, -0.35, 0, Math.PI * 2);
    ctx.ellipse(48, -36, 14, 9, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff0f5';
    ctx.beginPath();
    ctx.arc(40, -42, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawIllustration(
  ctx: CanvasRenderingContext2D,
  key: IllustrationKey,
  size: number
) {
  ctx.clearRect(0, 0, size, size);

  if (key === 'embrace') {
    drawStarfieldBackdrop(ctx, size, 101, 'rgba(255, 110, 165, 0.42)');

    // Soft glowing arch halo
    const halo = ctx.createRadialGradient(
      size * 0.5,
      size * 0.52,
      size * 0.08,
      size * 0.5,
      size * 0.52,
      size * 0.4
    );
    halo.addColorStop(0, 'rgba(255, 185, 212, 0.55)');
    halo.addColorStop(0.6, 'rgba(255, 92, 152, 0.2)');
    halo.addColorStop(1, 'rgba(255, 92, 152, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.52, size * 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Two cuddling bears
    drawCuteBear(ctx, size * 0.39, size * 0.62, 1.0, '#c89b82', '#e8b8b0', 0.14);
    drawCuteBear(
      ctx,
      size * 0.61,
      size * 0.63,
      0.98,
      '#fff0e8',
      '#f8c2d2',
      -0.14,
      '#ff5c94'
    );

    // Floating hearts above them
    ctx.save();
    ctx.shadowColor = '#ff5a96';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ff6aa2';
    drawHeartPath(ctx, size * 0.5, size * 0.22, 42);
    ctx.fill();

    ctx.fillStyle = '#ffd1e3';
    drawHeartPath(ctx, size * 0.31, size * 0.31, 18);
    ctx.fill();
    drawHeartPath(ctx, size * 0.72, size * 0.28, 20);
    ctx.fill();
    ctx.restore();

    drawSparkle(ctx, size * 0.2, size * 0.24, 12, '#ffe5f0');
    drawSparkle(ctx, size * 0.82, size * 0.42, 10, '#ffd4e6');
    drawSparkle(ctx, size * 0.78, size * 0.19, 8, '#ffffff');
  } else if (key === 'moonlight') {
    drawStarfieldBackdrop(ctx, size, 202, 'rgba(255, 130, 182, 0.38)');

    // Crescent moon
    ctx.save();
    ctx.shadowColor = '#ffd7a8';
    ctx.shadowBlur = 28;
    ctx.fillStyle = '#ffe9c6';
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.38, size * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#2d1227';
    ctx.beginPath();
    ctx.arc(size * 0.57, size * 0.35, size * 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Soft pink cloud hill
    const hill = ctx.createLinearGradient(0, size * 0.66, 0, size);
    hill.addColorStop(0, '#5a2243');
    hill.addColorStop(1, '#1e0a1a');
    ctx.fillStyle = hill;
    ctx.beginPath();
    ctx.ellipse(size * 0.5, size * 0.86, size * 0.62, size * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Two stylized silhouettes leaning together
    ctx.fillStyle = '#fff0f5';
    // Left figure
    ctx.beginPath();
    ctx.arc(size * 0.42, size * 0.57, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(size * 0.36, size * 0.62, 62, 110, 28);
    ctx.fill();

    // Right figure
    ctx.fillStyle = '#ffd0e2';
    ctx.beginPath();
    ctx.arc(size * 0.57, size * 0.59, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(size * 0.51, size * 0.64, 58, 102, 26);
    ctx.fill();

    // Glowing heart balloon held upward
    ctx.strokeStyle = 'rgba(255, 225, 238, 0.7)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.66);
    ctx.quadraticCurveTo(size * 0.47, size * 0.48, size * 0.5, size * 0.38);
    ctx.stroke();

    ctx.save();
    ctx.shadowColor = '#ff4d8d';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ff659f';
    drawHeartPath(ctx, size * 0.5, size * 0.28, 30);
    ctx.fill();
    ctx.restore();

    drawSparkle(ctx, size * 0.24, size * 0.26, 11, '#ffe6f0');
    drawSparkle(ctx, size * 0.78, size * 0.26, 13, '#fff3d6');
  } else if (key === 'eternity') {
    // Warm golden-amber romantic silhouette inspired by the video's "Para Siempre" card
    ctx.fillStyle = '#140808';
    ctx.fillRect(0, 0, size, size);

    const goldGlow = ctx.createRadialGradient(
      size * 0.5,
      size * 0.44,
      size * 0.04,
      size * 0.5,
      size * 0.48,
      size * 0.54
    );
    goldGlow.addColorStop(0, 'rgba(255, 226, 165, 0.85)');
    goldGlow.addColorStop(0.32, 'rgba(235, 152, 74, 0.48)');
    goldGlow.addColorStop(0.68, 'rgba(110, 44, 30, 0.35)');
    goldGlow.addColorStop(1, 'rgba(18, 7, 10, 1)');
    ctx.fillStyle = goldGlow;
    ctx.fillRect(0, 0, size, size);

    // Radiant golden heart behind couple
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 238, 198, 0.85)';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ffb85c';
    ctx.shadowBlur = 26;
    drawHeartPath(ctx, size * 0.5, size * 0.16, 128);
    ctx.stroke();
    ctx.restore();

    // Soft backlit silhouettes leaning foreheads together
    ctx.fillStyle = '#2d1212';
    // Left silhouette
    ctx.beginPath();
    ctx.arc(size * 0.38, size * 0.48, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(size * 0.22, size);
    ctx.quadraticCurveTo(size * 0.26, size * 0.58, size * 0.44, size * 0.58);
    ctx.quadraticCurveTo(size * 0.49, size * 0.72, size * 0.47, size);
    ctx.closePath();
    ctx.fill();

    // Right silhouette
    ctx.beginPath();
    ctx.arc(size * 0.62, size * 0.5, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(size * 0.78, size);
    ctx.quadraticCurveTo(size * 0.74, size * 0.6, size * 0.56, size * 0.6);
    ctx.quadraticCurveTo(size * 0.51, size * 0.74, size * 0.53, size);
    ctx.closePath();
    ctx.fill();

    // Central luminous heart ember between them
    ctx.save();
    ctx.shadowColor = '#ffe4a8';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#fff5db';
    drawHeartPath(ctx, size * 0.5, size * 0.52, 22);
    ctx.fill();
    ctx.restore();

    drawSparkle(ctx, size * 0.22, size * 0.28, 12, '#ffe9b8');
    drawSparkle(ctx, size * 0.8, size * 0.3, 14, '#fff4d4');
  } else if (key === 'umbrella') {
    drawStarfieldBackdrop(ctx, size, 404, 'rgba(244, 114, 182, 0.38)');

    // Falling glowing rose-light droplets
    ctx.strokeStyle = 'rgba(255, 198, 222, 0.32)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 24; i++) {
      const rx = ((i * 73) % size) * 0.92 + 16;
      const ry = ((i * 97) % (size * 0.75)) + 16;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 26);
      ctx.stroke();
    }

    // Umbrella handle
    ctx.strokeStyle = '#ffd1e3';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.36);
    ctx.lineTo(size * 0.5, size * 0.78);
    ctx.stroke();

    // Cozy glowing umbrella canopy
    const canopy = ctx.createLinearGradient(size * 0.18, size * 0.24, size * 0.82, size * 0.5);
    canopy.addColorStop(0, '#ff85b3');
    canopy.addColorStop(0.5, '#ff4f8e');
    canopy.addColorStop(1, '#c8296f');
    ctx.fillStyle = canopy;
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.44, size * 0.31, Math.PI, 0, false);
    ctx.quadraticCurveTo(size * 0.65, size * 0.37, size * 0.5, size * 0.44);
    ctx.quadraticCurveTo(size * 0.35, size * 0.37, size * 0.19, size * 0.44);
    ctx.closePath();
    ctx.fill();

    // Couple bears cozy under umbrella
    drawCuteBear(ctx, size * 0.41, size * 0.72, 0.8, '#e8c4c0', '#f7b2c4', 0.08);
    drawCuteBear(ctx, size * 0.59, size * 0.73, 0.78, '#fff2f5', '#f5a8c0', -0.08, '#ff70a6');

    ctx.save();
    ctx.shadowColor = '#ff72aa';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#ffd5e6';
    drawHeartPath(ctx, size * 0.5, size * 0.14, 24);
    ctx.fill();
    ctx.restore();
  } else if (key === 'lanterns') {
    drawStarfieldBackdrop(ctx, size, 505, 'rgba(255, 165, 130, 0.38)');

    // Ribbon connecting two glowing sky lanterns
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 206, 224, 0.65)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(size * 0.32, size * 0.58);
    ctx.bezierCurveTo(
      size * 0.32,
      size * 0.84,
      size * 0.68,
      size * 0.84,
      size * 0.68,
      size * 0.58
    );
    ctx.stroke();
    ctx.restore();

    const drawLantern = (lx: number, ly: number, r: number, color: string) => {
      const aura = ctx.createRadialGradient(lx, ly, r * 0.2, lx, ly, r * 1.9);
      aura.addColorStop(0, color);
      aura.addColorStop(0.55, 'rgba(255, 120, 160, 0.22)');
      aura.addColorStop(1, 'rgba(255, 120, 160, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(lx, ly, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff3e8';
      ctx.beginPath();
      ctx.roundRect(lx - r * 0.65, ly - r * 0.78, r * 1.3, r * 1.56, r * 0.5);
      ctx.fill();

      ctx.fillStyle = '#ff6b9d';
      drawHeartPath(ctx, lx, ly - r * 0.22, r * 0.32);
      ctx.fill();
    };

    drawLantern(size * 0.32, size * 0.44, 58, 'rgba(255, 184, 150, 0.62)');
    drawLantern(size * 0.68, size * 0.4, 62, 'rgba(255, 128, 178, 0.62)');

    drawSparkle(ctx, size * 0.5, size * 0.25, 16, '#fff0f6');
    drawSparkle(ctx, size * 0.18, size * 0.26, 10, '#ffe3c6');
    drawSparkle(ctx, size * 0.84, size * 0.68, 11, '#ffd4e6');
  } else {
    // 'promise' — Intertwined rose-gold rings inside a constellation halo
    drawStarfieldBackdrop(ctx, size, 606, 'rgba(235, 122, 174, 0.42)');

    // Constellation orbit ring
    ctx.strokeStyle = 'rgba(255, 198, 224, 0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, size * 0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Intertwined rose-gold rings
    ctx.save();
    ctx.lineWidth = 18;
    ctx.shadowBlur = 24;

    ctx.shadowColor = '#ff85b3';
    ctx.strokeStyle = '#ffbcd6';
    ctx.beginPath();
    ctx.arc(size * 0.42, size * 0.54, size * 0.15, 0, Math.PI * 2);
    ctx.stroke();

    ctx.shadowColor = '#ffcf96';
    ctx.strokeStyle = '#ffe5c4';
    ctx.beginPath();
    ctx.arc(size * 0.58, size * 0.54, size * 0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Glowing heart crown at center top
    ctx.save();
    ctx.shadowColor = '#ff5798';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#ff72aa';
    drawHeartPath(ctx, size * 0.5, size * 0.22, 34);
    ctx.fill();
    ctx.restore();

    drawSparkle(ctx, size * 0.5, size * 0.54, 14, '#ffffff');
    drawSparkle(ctx, size * 0.22, size * 0.32, 10, '#ffe3f0');
    drawSparkle(ctx, size * 0.78, size * 0.3, 12, '#ffe8c6');
    drawSparkle(ctx, size * 0.74, size * 0.76, 9, '#ffd2e4');
  }
}

const dataUrlCache = new Map<IllustrationKey, string>();

/**
 * Generates a high-resolution data URL for use in HTML <img> cards (intro & modal).
 */
export function getIllustrationDataUrl(key: IllustrationKey): string {
  const cached = dataUrlCache.get(key);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawIllustration(ctx, key, size);
  }
  const url = canvas.toDataURL('image/png');
  dataUrlCache.set(key, url);
  return url;
}

/**
 * Builds a circular framed CanvasTexture for an orbiting 3D memory card.
 */
export function createMemoryCardTexture(
  key: IllustrationKey,
  maxAnisotropy: number,
  imageElement?: HTMLImageElement
): THREE.CanvasTexture {
  const size = 384;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);

    // Outer soft pink glow halo
    const glow = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.28,
      size / 2,
      size / 2,
      size * 0.49
    );
    glow.addColorStop(0, 'rgba(255, 110, 170, 0.75)');
    glow.addColorStop(0.65, 'rgba(255, 78, 148, 0.25)');
    glow.addColorStop(1, 'rgba(255, 78, 148, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.49, 0, Math.PI * 2);
    ctx.fill();

    // Clipped rounded square/circle portrait
    const pad = 42;
    const innerSize = size - pad * 2;
    const radius = 56;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pad, pad, innerSize, innerSize, radius);
    ctx.clip();

    if (imageElement && imageElement.complete && imageElement.naturalWidth > 0) {
      const iw = imageElement.naturalWidth;
      const ih = imageElement.naturalHeight;
      const scale = Math.max(innerSize / iw, innerSize / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(
        imageElement,
        pad + (innerSize - dw) / 2,
        pad + (innerSize - dh) / 2,
        dw,
        dh
      );
    } else {
      const tmp = document.createElement('canvas');
      tmp.width = 512;
      tmp.height = 512;
      const tCtx = tmp.getContext('2d');
      if (tCtx) {
        drawIllustration(tCtx, key, 512);
        ctx.drawImage(tmp, pad, pad, innerSize, innerSize);
      }
    }
    ctx.restore();

    // Crisp luminous rose rim
    ctx.strokeStyle = 'rgba(255, 224, 238, 0.92)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(pad, pad, innerSize, innerSize, radius);
    ctx.stroke();

    // Little heart badge at top center
    ctx.fillStyle = '#ff5e9c';
    drawHeartPath(ctx, size / 2, pad - 15, 16);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Renders a glowing romantic phrase onto a transparent sprite texture.
 */
export function createPhraseTexture(
  phrase: string,
  maxAnisotropy: number,
  variant: 'rose' | 'white' | 'gold'
): THREE.CanvasTexture {
  const width = 512;
  const height = 112;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 40px "Playfair Display", Georgia, serif';

    const styles = {
      rose: { fill: '#ffc8de', glow: '#ff428e' },
      white: { fill: '#fff5f8', glow: '#ff78b0' },
      gold: { fill: '#ffe7c2', glow: '#ff7aa2' },
    }[variant];

    ctx.shadowColor = styles.glow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = styles.fill;
    ctx.fillText(phrase, width / 2, height / 2, width - 48);

    // Double pass for crisp glowing core
    ctx.shadowBlur = 6;
    ctx.fillText(phrase, width / 2, height / 2, width - 48);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a soft radial glow texture for particles and ambient bokeh sprites.
 */
export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.24, 'rgba(255, 200, 224, 0.85)');
    grad.addColorStop(0.55, 'rgba(255, 92, 156, 0.25)');
    grad.addColorStop(1, 'rgba(255, 64, 132, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
