import { HomeAssistant } from '../types';

/**
 * `<img>`, `<video>` and links can't send HA's bearer token. Authenticated
 * paths (`/api/…`, `/media/…`) need a signature from `auth/sign_path` instead,
 * which is what HA's own frontend uses.
 */

/** The parsed URL if it is an unsigned, same-origin HA path that needs auth. */
export function parseSignable(url: string): URL | undefined {
  try {
    const parsed = new URL(url, window.location.href);
    if (parsed.origin !== window.location.origin) return undefined;
    if (!/^\/(api|media)\//.test(parsed.pathname) || parsed.searchParams.has('authSig')) return undefined;
    return parsed;
  } catch {
    return undefined;
  }
}

/** Sign a URL from `parseSignable()`. Rejects if HA can't sign it. */
export async function signUrl(hass: HomeAssistant, parsed: URL, expires: number): Promise<string> {
  const path = `${parsed.pathname}${parsed.search}`;
  const res = await hass.callWS<{ path: string }>({ type: 'auth/sign_path', path, expires });
  // HA returns the path decoded, which breaks names containing "#", "?" or "%".
  // Keep our encoded path and only take the signature.
  const sig = /[?&]authSig=([^&#]+)$/.exec(res.path)?.[1];
  return sig ? `${path}${parsed.search ? '&' : '?'}authSig=${sig}${parsed.hash}` : res.path;
}
