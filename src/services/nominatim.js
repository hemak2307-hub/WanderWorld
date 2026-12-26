// OpenStreetMap Nominatim Global Geocoding Service
// Usage policy compliance:
// - Debounce callers (>= 450-500ms)
// - Minimum 1.1s spacing between live network requests
// - Cache results in memory & sessionStorage (30 min TTL)
// - Cancel stale requests with AbortController
// - Always display OpenStreetMap attribution with results

const NOMINATIM_ENDPOINT = 'https://nominatim.openstreetmap.org/search';
const CACHE_PREFIX = 'ww_nom_v1:';
const CACHE_TTL_MS = 30 * 60 * 1000;
const MIN_REQUEST_INTERVAL_MS = 1100;

const memoryCache = new Map();
let lastRequestAt = 0;

function readCache(key) {
  const mem = memoryCache.get(key);
  if (mem && Date.now() - mem.ts < CACHE_TTL_MS) {
    return mem.data;
  }
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.ts < CACHE_TTL_MS) {
      memoryCache.set(key, parsed);
      return parsed.data;
    }
    sessionStorage.removeItem(CACHE_PREFIX + key);
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
  return null;
}

function writeCache(key, data) {
  const entry = { ts: Date.now(), data };
  memoryCache.set(key, entry);
  try {
    sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function slugifyDestination(value = '') {
  return value
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

function formatPlaceType(item) {
  const raw = item.addresstype || item.type || item.class || 'place';
  return raw
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function normalizePlace(item) {
  const addr = item.address || {};
  const name =
    item.name ||
    item.namedetails?.['name:en'] ||
    item.namedetails?.name ||
    item.display_name?.split(',')[0]?.trim() ||
    'Unknown place';
  const country = addr.country || '';
  const region =
    addr.state ||
    addr.province ||
    addr.region ||
    addr.county ||
    addr.archipelago ||
    '';

  const slugBase = country && country.toLowerCase() !== name.toLowerCase()
    ? `${name}-${country}`
    : name;

  const lat = Number(item.lat);
  const lon = Number(item.lon);

  return {
    id: `${item.osm_type || 'node'}-${item.osm_id || slugifyDestination(slugBase)}`,
    slug: slugifyDestination(slugBase) || `place-${item.osm_id || Date.now()}`,
    name,
    country,
    countryCode: (addr.country_code || '').toUpperCase(),
    region,
    placeType: formatPlaceType(item),
    category: item.class || 'place',
    displayName: item.display_name || [name, region, country].filter(Boolean).join(', '),
    lat: Number.isFinite(lat) ? lat : null,
    lon: Number.isFinite(lon) ? lon : null,
    osmType: item.osm_type || null,
    osmId: item.osm_id ? String(item.osm_id) : null,
    importance: Number(item.importance) || 0,
    boundingbox: Array.isArray(item.boundingbox) ? item.boundingbox : null,
    source: 'nominatim',
  };
}

async function waitForRateLimit(signal) {
  const elapsed = Date.now() - lastRequestAt;
  const waitMs = MIN_REQUEST_INTERVAL_MS - elapsed;
  if (waitMs > 0) {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, waitMs);
      if (signal) {
        signal.addEventListener(
          'abort',
          () => {
            clearTimeout(timer);
            reject(new DOMException('Request aborted', 'AbortError'));
          },
          { once: true }
        );
      }
    });
  }
  lastRequestAt = Date.now();
}

export async function searchGlobalDestinations(rawQuery, { limit = 8, signal } = {}) {
  const query = rawQuery.trim();
  if (query.length < 2) {
    return [];
  }

  const cacheKey = `${query.toLowerCase()}::${limit}`;
  const cached = readCache(cacheKey);
  if (cached) {
    return cached;
  }

  await waitForRateLimit(signal);

  const params = new URLSearchParams({
    format: 'jsonv2',
    addressdetails: '1',
    namedetails: '1',
    limit: String(limit),
    'accept-language': 'en',
    q: query,
  });

  const response = await fetch(`${NOMINATIM_ENDPOINT}?${params.toString()}`, {
    signal,
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error(
        'Location search is temporarily rate-limited. Please pause a moment and try again.'
      );
    }
    throw new Error(`Unable to reach global location search (HTTP ${response.status}).`);
  }

  const json = await response.json();
  if (!Array.isArray(json)) {
    return [];
  }

  // Deduplicate by osm_type:osm_id while sorting by relevance importance
  const seen = new Set();
  const normalized = [];
  for (const item of json) {
    const place = normalizePlace(item);
    if (seen.has(place.id)) continue;
    seen.add(place.id);
    normalized.push(place);
  }

  normalized.sort((a, b) => b.importance - a.importance);
  writeCache(cacheKey, normalized);
  return normalized;
}

export function buildDestinationDetailUrl(place) {
  const slug = place.slug || slugifyDestination(
    place.country && place.country.toLowerCase() !== place.name.toLowerCase()
      ? `${place.name}-${place.country}`
      : place.name
  );
  const params = new URLSearchParams();
  if (place.name) params.set('name', place.name);
  if (place.country) params.set('country', place.country);
  if (place.region) params.set('region', place.region);
  if (place.placeType) params.set('type', place.placeType);
  if (place.displayName) params.set('display', place.displayName);
  if (Number.isFinite(place.lat)) params.set('lat', String(place.lat));
  if (Number.isFinite(place.lon)) params.set('lon', String(place.lon));
  if (place.osmType) params.set('osmType', place.osmType);
  if (place.osmId) params.set('osmId', place.osmId);
  return `/destination/${encodeURIComponent(slug)}?${params.toString()}`;
}
