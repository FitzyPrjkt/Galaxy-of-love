import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeOrbitPosition,
  generateAccretionSpiralCloud,
  generateHeartPointCloud,
  getCameraPreset,
  parseOrbitPhrases,
  sampleHeartCurve,
  sanitizeGalaxyConfig,
  wrapAngle,
} from './galaxyMath';
import { DEFAULT_GALAXY_CONFIG } from '../data/defaultContent';

test('sampleHeartCurve produces symmetric x values and finite coordinates', () => {
  const right = sampleHeartCurve(Math.PI / 2);
  const left = sampleHeartCurve(-Math.PI / 2);
  assert.ok(Math.abs(right.x - 16) < 1e-6);
  assert.ok(Math.abs(left.x + 16) < 1e-6);
  assert.ok(Math.abs(right.y - left.y) < 1e-6);
  assert.ok(Number.isFinite(right.y));
});

test('generateHeartPointCloud produces deterministic buffers with valid ranges', () => {
  const cloudA = generateHeartPointCloud(250, { seed: 42, centerY: 4.2 });
  const cloudB = generateHeartPointCloud(250, { seed: 42, centerY: 4.2 });

  assert.equal(cloudA.positions.length, 250 * 3);
  assert.equal(cloudA.colors.length, 250 * 3);
  assert.equal(cloudA.sizes.length, 250);
  assert.equal(cloudA.phases.length, 250);
  assert.deepEqual(Array.from(cloudA.positions), Array.from(cloudB.positions));

  for (let i = 0; i < 250; i++) {
    assert.ok(Number.isFinite(cloudA.positions[i * 3]));
    assert.ok(cloudA.colors[i * 3] >= 0 && cloudA.colors[i * 3] <= 1);
    assert.ok(cloudA.sizes[i] > 0);
  }
});

test('generateAccretionSpiralCloud keeps radii within configured disk envelope', () => {
  const cloud = generateAccretionSpiralCloud(400, {
    innerRadius: 2.0,
    outerRadius: 10.0,
    seed: 123,
  });

  assert.equal(cloud.positions.length, 400 * 3);
  for (let i = 0; i < 400; i++) {
    const x = cloud.positions[i * 3];
    const z = cloud.positions[i * 3 + 2];
    const r = Math.hypot(x, z);
    assert.ok(r >= 1.8 && r <= 10.6, `radius out of bounds: ${r}`);
  }
});

test('computeOrbitPosition and wrapAngle stay bounded and accurate', () => {
  const p = computeOrbitPosition(0, 8, 1.5, 0.8);
  assert.ok(Math.abs(p.x - 8) < 1e-6);
  assert.equal(p.y, 1.5);
  assert.ok(Math.abs(p.z) < 1e-6);

  const p90 = computeOrbitPosition(Math.PI / 2, 8, 0, 0.8);
  assert.ok(Math.abs(p90.x) < 1e-6);
  assert.ok(Math.abs(p90.z - 6.4) < 1e-6);

  assert.ok(Math.abs(wrapAngle(-Math.PI / 2) - (3 * Math.PI) / 2) < 1e-6);
  assert.ok(Math.abs(wrapAngle(Math.PI * 5) - Math.PI) < 1e-6);
});

test('sanitizeGalaxyConfig falls back safely and filters invalid image schemes', () => {
  assert.deepEqual(sanitizeGalaxyConfig(null), DEFAULT_GALAXY_CONFIG);

  const cleaned = sanitizeGalaxyConfig({
    introTitle: '  Untuk Kamu  ',
    orbitPhrases: ['  Satu ', '', 'Dua'],
    memories: [
      {
        id: 'custom-1',
        title: 'Kenangan Indah',
        message: 'Pesan manis',
        illustration: 'invalid-key',
        customImageUrl: 'javascript:alert(1)',
      },
    ],
  });

  assert.equal(cleaned.introTitle, 'Untuk Kamu');
  assert.deepEqual(cleaned.orbitPhrases, ['Satu', 'Dua']);
  assert.equal(cleaned.memories[0].title, 'Kenangan Indah');
  assert.equal(cleaned.memories[0].illustration, 'embrace');
  assert.equal(cleaned.memories[0].customImageUrl, undefined);
  assert.equal(cleaned.memories.length, DEFAULT_GALAXY_CONFIG.memories.length);
});

test('parseOrbitPhrases handles commas and newlines', () => {
  const result = parseOrbitPhrases('Aku Sayang Kamu, Cintaku\nSelamanya\n\nRindu ');
  assert.deepEqual(result, ['Aku Sayang Kamu', 'Cintaku', 'Selamanya', 'Rindu']);
});

test('getCameraPreset returns requested preset or default fallback', () => {
  assert.equal(getCameraPreset('top').label, 'Top');
  assert.equal(getCameraPreset('closeup').label, 'Close');
  assert.equal(getCameraPreset('default').label, 'Main');
});
