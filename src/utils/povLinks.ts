export const DEFAULT_SHARED_APP_URL =
  'https://ais-pre-7zxybcoqb5r4afcizzjnba-313428298770.asia-southeast1.run.app';

export interface LocationLike {
  hostname: string;
  origin: string;
  pathname: string;
  search?: string;
}

export interface PovUrls {
  baseUrl: string;
  partnerUrl: string;
  creatorUrl: string;
}

function normalizePathname(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed || '/';
}

/**
 * Returns true when the current URL opens the Creator Studio ("POV kamu").
 * Supports both clean Vercel path (/studio) and legacy query param (?studio=1).
 */
export function isStudioRoute(location?: {
  pathname: string;
  search?: string;
}): boolean {
  if (!location) return false;
  const path = normalizePathname(location.pathname).toLowerCase();
  if (path === '/studio') {
    return true;
  }
  if (!location.search) return false;
  try {
    return new URLSearchParams(location.search).get('studio') === '1';
  } catch {
    return false;
  }
}

/**
 * Resolves the public origin for both Partner POV and Creator POV links.
 * Falls back to the shared preview URL on localhost and private ais-dev hosts.
 */
export function resolvePublicBaseUrl(currentLocation?: LocationLike): string {
  if (!currentLocation) {
    return DEFAULT_SHARED_APP_URL;
  }
  const host = currentLocation.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.startsWith('ais-dev-')
  ) {
    return DEFAULT_SHARED_APP_URL;
  }

  let path = normalizePathname(currentLocation.pathname);
  if (path.toLowerCase() === '/studio') {
    path = '/';
  } else if (path.toLowerCase().endsWith('/studio')) {
    path = path.slice(0, -'/studio'.length) || '/';
  }

  return path === '/'
    ? currentLocation.origin
    : `${currentLocation.origin}${path}`;
}

/**
 * Builds clean shareable URLs for both Partner POV (/) and Creator POV (/studio).
 */
export function resolvePovUrls(currentLocation?: LocationLike): PovUrls {
  const baseUrl = resolvePublicBaseUrl(currentLocation);
  const partnerUrl = baseUrl;
  const creatorUrl = `${baseUrl.replace(/\/+$/, '')}/studio`;
  return { baseUrl, partnerUrl, creatorUrl };
}
