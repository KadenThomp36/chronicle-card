import { HassConnection, HomeAssistant } from '../types';
import { MEDIA_CACHE_TTL, MEDIA_URL_EXPIRES } from '../constants';
import { parseSignable, signUrl } from './sign-url';

interface CacheEntry {
  url: string;
  timestamp: number;
}

/**
 * Signed URLs keyed by media_content_id or unsigned path. An entry is reused
 * for MEDIA_CACHE_TTL, well inside MEDIA_URL_EXPIRES. Polls therefore see the
 * same URL (no re-render, no image reload), and a dashboard that stays open
 * gets a new one long before the old one expires.
 */
const cache = new Map<string, CacheEntry>();
/** Requests in flight, so events sharing an image ask HA once. */
const pending = new Map<string, Promise<string | undefined>>();
const watched = new WeakSet<HassConnection>();
/** Give the frontend time to refresh `hass.config` after a reconnect. */
const RECONNECT_SETTLE = 5000;
let reconnectedAt = 0;

function watchConnection(connection: HassConnection | undefined): void {
  if (!connection?.addEventListener || watched.has(connection)) return;
  watched.add(connection);
  connection.addEventListener('ready', () => {
    reconnectedAt = Date.now();
    pending.clear();
  });
}

/**
 * HA's signing secret changes when it restarts, so cached URLs are dropped
 * after a reconnect, but only once HA is running. Until then integrations may
 * still answer 404, and replacing the URL of a loaded image would break it.
 * Returns false while HA is starting: new URLs shouldn't be kept yet.
 */
function isSettled(hass: HomeAssistant): boolean {
  watchConnection(hass.connection);
  const running = (hass.config?.state ?? 'RUNNING') === 'RUNNING';
  if (reconnectedAt) {
    if (!running || Date.now() - reconnectedAt < RECONNECT_SETTLE) return false;
    reconnectedAt = 0;
    cache.clear();
  }
  return running;
}

function pruneCache(): void {
  const now = Date.now();
  for (const [key, entry] of cache) {
    if (now - entry.timestamp > MEDIA_CACHE_TTL) {
      cache.delete(key);
    }
  }
}

/** Cached `load()`. Failures give `undefined` and are retried on the next poll. */
function cachedUrl(hass: HomeAssistant, key: string, load: () => Promise<string | undefined>): Promise<string | undefined> {
  const settled = isSettled(hass);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.timestamp < MEDIA_CACHE_TTL) return Promise.resolve(hit.url);
  const running = pending.get(key);
  if (running) return running;

  pruneCache();
  const request: Promise<string | undefined> = load()
    .catch(() => undefined)
    .then((url) => {
      // Not ours any more: the connection was replaced while we waited
      if (pending.get(key) !== request) return url;
      pending.delete(key);
      if (url && settled) cache.set(key, { url, timestamp: Date.now() });
      return url;
    });
  pending.set(key, request);
  return request;
}

/**
 * Resolve a Home Assistant media_content_id to a playable/displayable URL via
 * `media_source/resolve_media`. Returns `undefined` on any failure (network
 * error, unknown media, etc.) so callers can safely fall back.
 */
export async function resolveMediaUrl(
  hass: HomeAssistant,
  mediaContentId: string,
): Promise<string | undefined> {
  if (!mediaContentId) return undefined;
  return cachedUrl(hass, mediaContentId, async () => {
    const result = await hass.callWS<{ url: string }>({
      type: 'media_source/resolve_media',
      media_content_id: mediaContentId,
    });
    return result?.url;
  });
}

/**
 * Make an image URL loadable by `<img>`: `media-source://` ids are resolved and
 * authenticated HA paths are signed. Everything else (`/local/…`, other
 * origins, already signed URLs) is returned unchanged. `undefined` means a
 * media id that couldn't be resolved.
 */
export async function authorizeImageUrl(hass: HomeAssistant, url: string): Promise<string | undefined> {
  if (url.startsWith('media-source://')) return resolveMediaUrl(hass, url);
  const parsed = parseSignable(url);
  if (!parsed) return url;
  const signed = await cachedUrl(hass, parsed.href, () => signUrl(hass, parsed, MEDIA_URL_EXPIRES));
  return signed ?? url;
}
