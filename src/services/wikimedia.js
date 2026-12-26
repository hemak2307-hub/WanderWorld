// Wikimedia Commons & Wikipedia Public API Services
// No API key is required. All calls use CORS-safe origin=* and strict caching.
// Never invents facts — returns only verified API data or clean empty arrays.

const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';
const WIKIPEDIA_API = 'https://en.wikipedia.org/w/api.php';
const WIKIPEDIA_SUMMARY = 'https://en.wikipedia.org/api/rest_v1/page/summary/';
const WIKIVOYAGE_API = 'https://en.wikivoyage.org/w/api.php';
const CACHE_PREFIX = 'ww_wiki_v2:';
const CACHE_TTL_MS = 60 * 60 * 1000;

const memoryCache = new Map();

function readCache(key) {
  const mem = memoryCache.get(key);
  if (mem && Date.now() - mem.ts < CACHE_TTL_MS) return mem.data;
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
    // Ignore storage quota restrictions
  }
  return null;
}

function writeCache(key, data) {
  const entry = { ts: Date.now(), data };
  memoryCache.set(key, entry);
  try {
    sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Ignore storage quota restrictions
  }
}

function stripHtml(value = '') {
  if (!value) return '';
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function isExcludedMediaTitle(title = '') {
  const lower = title.toLowerCase();
  const excluded = [
    'flag of',
    'coat of arms',
    'logo',
    'icon',
    'locator map',
    'location map',
    'map of',
    'emblem',
    'seal of',
    'blank map',
    'orthographic projection',
    'stub',
    'symbol',
    'signature',
    'coin',
    'stamp',
    'poster',
    'diagram',
    'chart',
    'graph',
    'banner',
    'escudo',
    'bandera',
    'wappen',
  ];
  return excluded.some((word) => lower.includes(word));
}

function cleanFileTitle(rawTitle = '') {
  return rawTitle
    .replace(/^File:/i, '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function queryCommons(searchQuery, { limit = 16, signal } = {}) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: searchQuery,
    gsrlimit: String(limit),
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '960',
  });

  const response = await fetch(`${COMMONS_API}?${params.toString()}`, { signal });
  if (!response.ok) {
    throw new Error(`Wikimedia Commons request failed (HTTP ${response.status}).`);
  }

  const data = await response.json();
  const pages = Object.values(data?.query?.pages || {});

  const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const photos = [];
  const seenUrls = new Set();

  pages.sort((a, b) => (a.index || 0) - (b.index || 0));

  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    if (!allowedMimes.has(info.mime)) continue;
    if (isExcludedMediaTitle(page.title)) continue;

    const width = info.thumbwidth || info.width || 0;
    const height = info.thumbheight || info.height || 0;
    if (info.width < 640 || info.height < 380) continue;

    // Skip extreme banners/vertical strips
    const ratio = width / (height || 1);
    if (ratio > 2.6 || ratio < 0.55) continue;

    const url = info.thumburl || info.url;
    if (!url || seenUrls.has(url)) continue;
    seenUrls.add(url);

    const meta = info.extmetadata || {};
    const photographer =
      stripHtml(meta.Artist?.value) ||
      stripHtml(meta.Credit?.value) ||
      'Wikimedia Commons contributor';
    const license =
      stripHtml(meta.LicenseShortName?.value) ||
      stripHtml(meta.UsageTerms?.value) ||
      'See Wikimedia file page';
    const licenseUrl = meta.LicenseUrl?.value || '';
    const description = stripHtml(meta.ImageDescription?.value).slice(0, 220);

    photos.push({
      id: String(page.pageid),
      title: cleanFileTitle(page.title),
      url,
      fullUrl: info.url || url,
      width,
      height,
      photographer: photographer.slice(0, 110),
      license: license.slice(0, 80),
      licenseUrl: /^https?:\/\//i.test(licenseUrl) ? licenseUrl : '',
      description,
      commonsUrl:
        info.descriptionurl ||
        `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title)}`,
    });
  }

  return photos;
}

export async function fetchWikimediaPhotos({ name, country = '', limit = 8, signal }) {
  const cleanName = (name || '').trim();
  if (!cleanName) return [];

  const cacheKey = `commons:${cleanName.toLowerCase()}:${country.toLowerCase()}:${limit}`;
  const cached = readCache(cacheKey);
  if (cached) return cached;

  const queries = [];
  if (country && country.toLowerCase() !== cleanName.toLowerCase()) {
    queries.push(`${cleanName} ${country}`);
  }
  queries.push(cleanName);

  const collected = [];
  const seenIds = new Set();

  for (const q of queries) {
    if (collected.length >= limit) break;
    try {
      const results = await queryCommons(`${q} filetype:bitmap`, {
        limit: Math.max(limit * 2, 16),
        signal,
      });
      for (const item of results) {
        if (seenIds.has(item.id)) continue;
        seenIds.add(item.id);
        collected.push(item);
        if (collected.length >= limit) break;
      }
    } catch (err) {
      if (err.name === 'AbortError') throw err;
      // Continue trying fallback query before surfacing error if completely empty
      if (collected.length === 0 && q === queries[queries.length - 1]) {
        throw err;
      }
    }
  }

  writeCache(cacheKey, collected);
  return collected;
}

async function fetchSummaryByTitle(title, signal) {
  const response = await fetch(
    `${WIKIPEDIA_SUMMARY}${encodeURIComponent(title.replace(/ /g, '_'))}`,
    { signal }
  );
  if (!response.ok) return null;
  const data = await response.json();
  if (!data?.extract || data.type === 'disambiguation') return null;

  return {
    title: data.title,
    subtitle: data.description || '',
    extract: data.extract,
    wikipediaUrl: data.content_urls?.desktop?.page || '',
    thumbnail: data.thumbnail?.source || null,
    coordinates: data.coordinates || null,
  };
}

export async function fetchWikipediaOverview({ name, country = '', signal }) {
  const cleanName = (name || '').trim();
  if (!cleanName) return null;

  const cacheKey = `summary:${cleanName.toLowerCase()}:${country.toLowerCase()}`;
  const cached = readCache(cacheKey);
  if (cached) return cached;

  // Attempt exact title first when safe, then search API for best match
  const candidates = [];
  if (country && country.toLowerCase() !== cleanName.toLowerCase()) {
    candidates.push(`${cleanName}, ${country}`);
  }
  candidates.push(cleanName);

  let overview = null;
  for (const title of candidates) {
    try {
      const hit = await fetchSummaryByTitle(title, signal);
      if (hit) {
        overview = hit;
        break;
      }
    } catch (err) {
      if (err.name === 'AbortError') throw err;
    }
  }

  if (!overview) {
    const searchQuery =
      country && country.toLowerCase() !== cleanName.toLowerCase()
        ? `${cleanName} ${country}`
        : cleanName;
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      origin: '*',
      list: 'search',
      srsearch: searchQuery,
      srlimit: '3',
    });
    const res = await fetch(`${WIKIPEDIA_API}?${params.toString()}`, { signal });
    if (res.ok) {
      const data = await res.json();
      const firstTitle = data?.query?.search?.[0]?.title;
      if (firstTitle) {
        overview = await fetchSummaryByTitle(firstTitle, signal);
      }
    }
  }

  if (overview) {
    writeCache(cacheKey, overview);
  }
  return overview;
}

function isUsefulAttractionTitle(title = '', excludeName = '') {
  const lower = title.toLowerCase();
  const base = excludeName.toLowerCase();
  if (base && lower === base) return false;
  const noise = [
    'list of',
    'history of',
    'economy of',
    'geography of',
    'demographics of',
    'politics of',
    'government of',
    'education in',
    'transport in',
    'music of',
    'sport in',
    'climate of',
    'religion in',
    'culture of',
    'municipality',
    'constituency',
    'election',
    'district of',
    'subdivision',
    'census',
    'airport',
    'railway station',
    'highway',
    'school',
    'university',
    'hospital',
    'embassy',
    'consulate',
    'police',
    'prefecture',
    'archdiocese',
    'diocese',
    'ministry of',
    'court of',
    'battle of',
    'massacre',
  ];
  return !noise.some((word) => lower.includes(word));
}

export async function fetchNearbyAttractions({
  name,
  country = '',
  lat,
  lon,
  limit = 8,
  signal,
}) {
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lon);
  const cacheKey = `attr:${(name || '').toLowerCase()}:${hasCoords ? `${lat.toFixed(2)},${lon.toFixed(2)}` : country.toLowerCase()}`;
  const cached = readCache(cacheKey);
  if (cached) return cached;

  let items = [];

  if (hasCoords) {
    const geoParams = new URLSearchParams({
      action: 'query',
      format: 'json',
      origin: '*',
      generator: 'geosearch',
      ggscoord: `${lat}|${lon}`,
      ggsradius: '10000',
      ggslimit: '24',
      prop: 'description|pageimages|coordinates|info',
      inprop: 'url',
      piprop: 'thumbnail',
      pithumbsize: '600',
    });

    try {
      const res = await fetch(`${WIKIPEDIA_API}?${geoParams.toString()}`, { signal });
      if (res.ok) {
        const data = await res.json();
        const pages = Object.values(data?.query?.pages || {});
        items = pages
          .filter((p) => p.title && isUsefulAttractionTitle(p.title, name))
          .map((p) => ({
            id: String(p.pageid),
            name: p.title,
            description: p.description || '',
            thumbnail: p.thumbnail?.source || null,
            lat: p.coordinates?.[0]?.lat ?? null,
            lon: p.coordinates?.[0]?.lon ?? null,
            url: p.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
            country,
          }))
          .sort((a, b) => Number(Boolean(b.thumbnail)) - Number(Boolean(a.thumbnail)))
          .slice(0, limit);
      }
    } catch (err) {
      if (err.name === 'AbortError') throw err;
    }
  }

  // Fallback for countries/large regions where a single geosearch point misses major sights
  if (items.length < 4 && name) {
    const searchParams = new URLSearchParams({
      action: 'query',
      format: 'json',
      origin: '*',
      generator: 'search',
      gsrsearch: `tourist attractions landmarks in ${name} ${country}`.trim(),
      gsrlimit: '14',
      prop: 'description|pageimages|coordinates|info',
      inprop: 'url',
      piprop: 'thumbnail',
      pithumbsize: '600',
    });
    try {
      const res = await fetch(`${WIKIPEDIA_API}?${searchParams.toString()}`, { signal });
      if (res.ok) {
        const data = await res.json();
        const pages = Object.values(data?.query?.pages || {});
        const existing = new Set(items.map((i) => i.name.toLowerCase()));
        for (const p of pages) {
          if (!p.title || existing.has(p.title.toLowerCase())) continue;
          if (!isUsefulAttractionTitle(p.title, name)) continue;
          items.push({
            id: String(p.pageid),
            name: p.title,
            description: p.description || '',
            thumbnail: p.thumbnail?.source || null,
            lat: p.coordinates?.[0]?.lat ?? null,
            lon: p.coordinates?.[0]?.lon ?? null,
            url: p.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
            country,
          });
          existing.add(p.title.toLowerCase());
          if (items.length >= limit) break;
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') throw err;
    }
  }

  writeCache(cacheKey, items);
  return items;
}

const WIKIVOYAGE_SECTION_ALLOW = new Set([
  'understand',
  'get in',
  'get around',
  'see',
  'do',
  'buy',
  'eat',
  'drink',
  'sleep',
  'stay safe',
  'respect',
  'cope',
]);

async function fetchWikivoyagePageSections(pageTitle, signal) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    titles: pageTitle,
    prop: 'extracts|info',
    inprop: 'url',
    explaintext: '1',
    exlimit: '1',
  });
  const res = await fetch(`${WIKIVOYAGE_API}?${params.toString()}`, { signal });
  if (!res.ok) return null;
  const data = await res.json();
  const page = Object.values(data?.query?.pages || {})[0];
  if (!page || page.missing || !page.extract) return null;

  const sections = [];
  const parts = page.extract.split(/\n==\s*([^=]+?)\s*==\n/);
  const intro = stripHtml(parts[0] || '').slice(0, 500);

  for (let i = 1; i < parts.length; i += 2) {
    const heading = (parts[i] || '').trim();
    const body = (parts[i + 1] || '')
      .replace(/===+[^=]+===+/g, '\n')
      .replace(/\s+\n/g, '\n')
      .trim();
    if (!body) continue;
    if (!WIKIVOYAGE_SECTION_ALLOW.has(heading.toLowerCase())) continue;
    sections.push({
      heading,
      excerpt: body.slice(0, 380).trim(),
    });
    if (sections.length >= 6) break;
  }

  if (!intro && sections.length === 0) return null;

  return {
    title: page.title,
    intro,
    sections,
    url:
      page.fullurl ||
      `https://en.wikivoyage.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
  };
}

export async function fetchWikivoyageGuide({ name, country = '', signal }) {
  const cleanName = (name || '').trim();
  if (!cleanName) return null;

  const cacheKey = `wikivoyage:${cleanName.toLowerCase()}:${country.toLowerCase()}`;
  const cached = readCache(cacheKey);
  if (cached) return cached;

  let guide = await fetchWikivoyagePageSections(cleanName, signal).catch((err) => {
    if (err.name === 'AbortError') throw err;
    return null;
  });

  if (!guide) {
    const query =
      country && country.toLowerCase() !== cleanName.toLowerCase()
        ? `${cleanName} ${country}`
        : cleanName;
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      origin: '*',
      list: 'search',
      srsearch: query,
      srlimit: '3',
    });
    try {
      const res = await fetch(`${WIKIVOYAGE_API}?${params.toString()}`, { signal });
      if (res.ok) {
        const data = await res.json();
        const hitTitle = data?.query?.search?.[0]?.title;
        if (hitTitle) {
          guide = await fetchWikivoyagePageSections(hitTitle, signal);
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') throw err;
    }
  }

  if (guide) {
    writeCache(cacheKey, guide);
  }
  return guide;
}
