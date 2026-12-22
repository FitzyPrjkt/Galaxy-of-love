import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SHARED_APP_URL,
  isStudioRoute,
  resolvePovUrls,
  resolvePublicBaseUrl,
} from './povLinks';

test('isStudioRoute matches clean /studio path and legacy ?studio=1 query', () => {
  assert.equal(isStudioRoute({ pathname: '/studio', search: '' }), true);
  assert.equal(isStudioRoute({ pathname: '/studio/', search: '' }), true);
  assert.equal(isStudioRoute({ pathname: '/STUDIO', search: '' }), true);
  assert.equal(isStudioRoute({ pathname: '/', search: '?studio=1' }), true);
  assert.equal(isStudioRoute({ pathname: '/', search: '?studio=0' }), false);
  assert.equal(isStudioRoute({ pathname: '/', search: '' }), false);
  assert.equal(isStudioRoute({ pathname: '/memories', search: '' }), false);
});

test('resolvePublicBaseUrl strips /studio on Vercel production domains', () => {
  assert.equal(
    resolvePublicBaseUrl({
      hostname: 'our-love-galaxy.vercel.app',
      origin: 'https://our-love-galaxy.vercel.app',
      pathname: '/studio',
    }),
    'https://our-love-galaxy.vercel.app'
  );
  assert.equal(
    resolvePublicBaseUrl({
      hostname: 'our-love-galaxy.vercel.app',
      origin: 'https://our-love-galaxy.vercel.app',
      pathname: '/studio/',
    }),
    'https://our-love-galaxy.vercel.app'
  );
});

test('resolvePovUrls returns clean partner and creator links for Vercel and falls back on localhost', () => {
  assert.deepEqual(
    resolvePovUrls({
      hostname: 'our-love-galaxy.vercel.app',
      origin: 'https://our-love-galaxy.vercel.app',
      pathname: '/studio',
    }),
    {
      baseUrl: 'https://our-love-galaxy.vercel.app',
      partnerUrl: 'https://our-love-galaxy.vercel.app',
      creatorUrl: 'https://our-love-galaxy.vercel.app/studio',
    }
  );

  assert.deepEqual(
    resolvePovUrls({
      hostname: 'localhost',
      origin: 'http://localhost:3000',
      pathname: '/studio',
    }),
    {
      baseUrl: DEFAULT_SHARED_APP_URL,
      partnerUrl: DEFAULT_SHARED_APP_URL,
      creatorUrl: `${DEFAULT_SHARED_APP_URL}/studio`,
    }
  );
});
