import { SUPABASE_CONFIG_MESSAGE, isSupabaseConfigured, supabase } from '../lib/supabase';

const CACHE_PREFIX = 'ww_flights_v1:';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const memoryCache = new Map();

export const CABIN_CLASS_MAP = {
  Economy: 1,
  'Premium Economy': 2,
  Business: 3,
  First: 4,
};

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AED', 'AUD', 'CAD', 'SGD'];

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
    // Ignore storage quota errors
  }
  return null;
}

function writeCache(key, data) {
  const entry = { ts: Date.now(), data };
  memoryCache.set(key, entry);
  try {
    sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
}

async function invokeFlightFunction(body) {
  if (!isSupabaseConfigured || !supabase) {
    const err = new Error(SUPABASE_CONFIG_MESSAGE);
    err.code = 'MISSING_SUPABASE';
    throw err;
  }

  const { data, error } = await supabase.functions.invoke('flight-search', {
    body,
  });

  if (error) {
    // Supabase returns FunctionsHttpError for non-2xx responses
    let detailed = error.message || 'Unable to search flights right now.';
    let code = 'FUNCTION_ERROR';
    try {
      if (error.context && typeof error.context.json === 'function') {
        const parsed = await error.context.json();
        if (parsed?.error) detailed = parsed.error;
        if (parsed?.code) code = parsed.code;
      }
    } catch {
      // Keep default error message
    }
    if (error.status === 404 || /not found/i.test(detailed)) {
      code = 'FUNCTION_NOT_DEPLOYED';
      detailed =
        'The flight-search Supabase Edge Function is not deployed yet. Deploy supabase/functions/flight-search and set SERPAPI_API_KEY in Edge Function secrets.';
    }
    const err = new Error(detailed);
    err.code = code;
    throw err;
  }

  if (data?.error) {
    const err = new Error(data.error);
    err.code = data.code || 'PROVIDER_ERROR';
    throw err;
  }

  return data;
}

export async function searchFlights({
  origin,
  destination,
  departDate,
  returnDate,
  tripType,
  adults,
  cabin,
  currency = 'USD',
}) {
  const departureId = origin.trim().toUpperCase();
  const arrivalId = destination.trim().toUpperCase();
  const travelClass = CABIN_CLASS_MAP[cabin] || 1;
  const cacheKey = `srch:${departureId}:${arrivalId}:${departDate}:${returnDate || 'ow'}:${tripType}:${adults}:${travelClass}:${currency}`;

  const cached = readCache(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const result = await invokeFlightFunction({
    mode: 'search',
    departure_id: departureId,
    arrival_id: arrivalId,
    outbound_date: departDate,
    return_date: tripType === 'round-trip' ? returnDate : undefined,
    trip_type: tripType,
    adults: Number(adults),
    travel_class: travelClass,
    currency,
  });

  writeCache(cacheKey, result);
  return result;
}

export async function fetchReturnFlights({
  origin,
  destination,
  departDate,
  returnDate,
  adults,
  cabin,
  currency = 'USD',
  departureToken,
}) {
  const departureId = origin.trim().toUpperCase();
  const arrivalId = destination.trim().toUpperCase();
  const travelClass = CABIN_CLASS_MAP[cabin] || 1;
  const cacheKey = `ret:${departureId}:${arrivalId}:${departDate}:${returnDate}:${adults}:${travelClass}:${currency}:${departureToken.slice(-40)}`;

  const cached = readCache(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const result = await invokeFlightFunction({
    mode: 'returns',
    departure_id: departureId,
    arrival_id: arrivalId,
    outbound_date: departDate,
    return_date: returnDate,
    trip_type: 'round-trip',
    adults: Number(adults),
    travel_class: travelClass,
    currency,
    departure_token: departureToken,
  });

  writeCache(cacheKey, result);
  return result;
}

export async function fetchBookingOptions({
  origin,
  destination,
  departDate,
  returnDate,
  tripType,
  currency = 'USD',
  bookingToken,
}) {
  const resolvedTripType =
    tripType === 'one-way' || tripType === 'round-trip'
      ? tripType
      : returnDate
      ? 'round-trip'
      : 'one-way';
  const cacheKey = `book:${resolvedTripType}:${currency}:${bookingToken.slice(-48)}`;
  const cached = readCache(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const result = await invokeFlightFunction({
    mode: 'booking',
    trip_type: resolvedTripType,
    departure_id: origin.trim().toUpperCase(),
    arrival_id: destination.trim().toUpperCase(),
    outbound_date: departDate,
    return_date: resolvedTripType === 'round-trip' ? returnDate || undefined : undefined,
    currency,
    booking_token: bookingToken,
  });

  writeCache(cacheKey, result);
  return result;
}

export function formatDuration(minutes) {
  if (!Number.isFinite(minutes) || minutes <= 0) return 'Duration unavailable';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatPrice(amount, currency = 'USD') {
  if (!Number.isFinite(amount)) return 'Fare unavailable';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export function formatFlightTime(raw = '') {
  if (!raw) return '—';
  // SerpApi returns "YYYY-MM-DD HH:MM"
  const parts = raw.split(' ');
  return parts[1] || raw;
}

export function formatFlightDate(raw = '') {
  if (!raw) return '';
  return raw.split(' ')[0] || '';
}
