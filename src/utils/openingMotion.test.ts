import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampPositionToViewport,
  generateHeartBurst,
  generateStarField,
  pickEvasiveNoPosition,
  shouldAdvanceFromLoading,
} from './openingMotion';

test('pickEvasiveNoPosition always stays inside visible viewport and avoids YES button', () => {
  const viewport = { width: 390, height: 844 };
  const noSize = { width: 112, height: 46 };
  const yesRect = { left: 72, top: 430, width: 118, height: 46 };
  let seed = 42;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  let current = { left: 205, top: 430 };
  for (let i = 0; i < 40; i++) {
    const next = pickEvasiveNoPosition(viewport, noSize, yesRect, current, rng, 20);
    assert.ok(next.left >= 20, `left out of bounds: ${next.left}`);
    assert.ok(next.top >= 20, `top out of bounds: ${next.top}`);
    assert.ok(
      next.left + noSize.width <= viewport.width - 20,
      `right out of bounds: ${next.left + noSize.width}`
    );
    assert.ok(
      next.top + noSize.height <= viewport.height - 20,
      `bottom out of bounds: ${next.top + noSize.height}`
    );

    const overlapsYes = !(
      next.left + noSize.width + 10 < yesRect.left ||
      next.left > yesRect.left + yesRect.width + 10 ||
      next.top + noSize.height + 10 < yesRect.top ||
      next.top > yesRect.top + yesRect.height + 10
    );
    assert.equal(overlapsYes, false, 'NO button should never cover YES button');
    current = next;
  }
});

test('clampPositionToViewport keeps floating button visible after resize', () => {
  const clamped = clampPositionToViewport(
    { left: 900, top: 900 },
    { width: 120, height: 48 },
    { width: 390, height: 844 },
    18
  );
  assert.equal(clamped.left, 252);
  assert.equal(clamped.top, 778);
});

test('generateStarField and generateHeartBurst are deterministic and finite', () => {
  const starsA = generateStarField(20, 123);
  const starsB = generateStarField(20, 123);
  assert.deepEqual(starsA, starsB);
  assert.equal(starsA.length, 20);

  const burst = generateHeartBurst(16, 456);
  assert.equal(burst.length, 16);
  for (const p of burst) {
    assert.ok(Number.isFinite(p.dxPx) && Number.isFinite(p.dyPx));
  }
});

test('shouldAdvanceFromLoading waits for minimum duration and homepage readiness', () => {
  assert.equal(shouldAdvanceFromLoading(1200, true, 2600), false);
  assert.equal(shouldAdvanceFromLoading(2700, false, 2600, 5500), false);
  assert.equal(shouldAdvanceFromLoading(2700, true, 2600, 5500), true);
  assert.equal(shouldAdvanceFromLoading(5600, false, 2600, 5500), true);
});
