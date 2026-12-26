import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_MAX = 15;

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

function getServiceClient() {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function resolveSubject(req: Request, serviceClient: ReturnType<typeof getServiceClient>) {
  const authHeader = req.headers.get('authorization') || '';
  if (authHeader.startsWith('Bearer ') && serviceClient) {
    const token = authHeader.slice(7).trim();
    if (token) {
      const { data } = await serviceClient.auth.getUser(token);
      if (data?.user?.id) return `user:${data.user.id}`;
    }
  }
  const forwarded = req.headers.get('x-forwarded-for') || 'unknown';
  const ip = forwarded.split(',')[0].trim();
  const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip));
  const hashHex = Array.from(new Uint8Array(hashBuf))
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `ip:${hashHex}`;
}

async function checkRateLimit(
  serviceClient: ReturnType<typeof getServiceClient>,
  bucket: string,
  subject: string
) {
  if (!serviceClient) return { allowed: true };
  try {
    const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
    const { count, error } = await serviceClient
      .from('api_rate_limits')
      .select('id', { count: 'exact', head: true })
      .eq('bucket', bucket)
      .eq('subject', subject)
      .gte('created_at', since);

    if (error) return { allowed: true }; // Do not break if table not migrated yet
    if ((count || 0) >= RATE_LIMIT_MAX) {
      return {
        allowed: false,
        retryAfter: '1 hour',
      };
    }
    await serviceClient.from('api_rate_limits').insert({ bucket, subject });
    return { allowed: true };
  } catch {
    return { allowed: true };
  }
}

function isValidAirportOrKg(code: string) {
  return /^[A-Z]{3}$/.test(code) || /^\/m\/[a-z0-9_]+$/i.test(code);
}

function isValidDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function normalizeFlightOption(option: Record<string, unknown>, group: string, index: number) {
  const segments = Array.isArray(option.flights)
    ? (option.flights as Array<Record<string, unknown>>)
    : [];
  const layovers = Array.isArray(option.layovers)
    ? (option.layovers as Array<Record<string, unknown>>)
    : [];

  const first = segments[0] || {};
  const last = segments[segments.length - 1] || first;
  const firstDep = (first.departure_airport || {}) as Record<string, unknown>;
  const lastArr = (last.arrival_airport || {}) as Record<string, unknown>;

  const airlines = Array.from(
    new Set(
      segments
        .map((s) => (typeof s.airline === 'string' ? s.airline : ''))
        .filter(Boolean)
    )
  );
  const flightNumbers = segments
    .map((s) => (typeof s.flight_number === 'string' ? s.flight_number : ''))
    .filter(Boolean);

  return {
    id: `${group}-${index}-${flightNumbers.join('_') || firstDep.time || index}`,
    group,
    airlines,
    primaryAirline: airlines[0] || 'Unknown airline',
    airlineLogo:
      typeof option.airline_logo === 'string'
        ? option.airline_logo
        : typeof first.airline_logo === 'string'
        ? first.airline_logo
        : null,
    flightNumbers,
    departureAirport: {
      id: typeof firstDep.id === 'string' ? firstDep.id : '',
      name: typeof firstDep.name === 'string' ? firstDep.name : '',
      time: typeof firstDep.time === 'string' ? firstDep.time : '',
    },
    arrivalAirport: {
      id: typeof lastArr.id === 'string' ? lastArr.id : '',
      name: typeof lastArr.name === 'string' ? lastArr.name : '',
      time: typeof lastArr.time === 'string' ? lastArr.time : '',
    },
    totalDurationMinutes:
      typeof option.total_duration === 'number' ? option.total_duration : null,
    stops: Math.max(0, segments.length - 1),
    layovers: layovers.map((l) => ({
      id: typeof l.id === 'string' ? l.id : '',
      name: typeof l.name === 'string' ? l.name : '',
      durationMinutes: typeof l.duration === 'number' ? l.duration : null,
      overnight: Boolean(l.overnight),
    })),
    segments: segments.map((s) => {
      const dep = (s.departure_airport || {}) as Record<string, unknown>;
      const arr = (s.arrival_airport || {}) as Record<string, unknown>;
      return {
        airline: typeof s.airline === 'string' ? s.airline : '',
        flightNumber: typeof s.flight_number === 'string' ? s.flight_number : '',
        airplane: typeof s.airplane === 'string' ? s.airplane : '',
        travelClass: typeof s.travel_class === 'string' ? s.travel_class : '',
        durationMinutes: typeof s.duration === 'number' ? s.duration : null,
        departureAirport: {
          id: typeof dep.id === 'string' ? dep.id : '',
          name: typeof dep.name === 'string' ? dep.name : '',
          time: typeof dep.time === 'string' ? dep.time : '',
        },
        arrivalAirport: {
          id: typeof arr.id === 'string' ? arr.id : '',
          name: typeof arr.name === 'string' ? arr.name : '',
          time: typeof arr.time === 'string' ? arr.time : '',
        },
      };
    }),
    price: typeof option.price === 'number' ? option.price : null,
    type: typeof option.type === 'string' ? option.type : '',
    carbonEmissionsKg:
      option.carbon_emissions &&
      typeof (option.carbon_emissions as Record<string, unknown>).this_flight === 'number'
        ? Math.round(
            ((option.carbon_emissions as Record<string, unknown>).this_flight as number) / 1000
          )
        : null,
    departureToken:
      typeof option.departure_token === 'string' ? option.departure_token : null,
    bookingToken:
      typeof option.booking_token === 'string' ? option.booking_token : null,
  };
}

function normalizeBookingOptions(raw: Record<string, unknown>) {
  const list = Array.isArray(raw.booking_options)
    ? (raw.booking_options as Array<Record<string, unknown>>)
    : [];
  const options = [];
  for (const entry of list) {
    const together = (entry.together || entry.departing || null) as Record<string, unknown> | null;
    if (!together) continue;
    const reqObj = (together.booking_request || {}) as Record<string, unknown>;
    const rawUrl = typeof reqObj.url === 'string' ? reqObj.url : '';
    options.push({
      bookWith: typeof together.book_with === 'string' ? together.book_with : 'Booking partner',
      airline: Boolean(together.airline),
      price: typeof together.price === 'number' ? together.price : null,
      marketedAs: Array.isArray(together.marketed_as) ? together.marketed_as : [],
      url: /^https?:\/\//i.test(rawUrl) ? rawUrl : null,
    });
  }
  return options;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  const serpApiKey = Deno.env.get('SERPAPI_API_KEY')?.trim();
  if (!serpApiKey) {
    return jsonResponse(
      {
        error:
          'SERPAPI_API_KEY is not configured in Supabase Edge Function secrets yet.',
        code: 'MISSING_SECRET',
      },
      503
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const mode = typeof body.mode === 'string' ? body.mode : 'search';
  const currency =
    typeof body.currency === 'string' && /^[A-Z]{3}$/.test(body.currency.toUpperCase())
      ? body.currency.toUpperCase()
      : 'USD';

  const serviceClient = getServiceClient();
  const subject = await resolveSubject(req, serviceClient);

  const params = new URLSearchParams({
    engine: 'google_flights',
    api_key: serpApiKey,
    hl: 'en',
    currency,
  });

  let cacheKey = '';

  if (mode === 'search' || mode === 'returns') {
    const departureId = String(body.departure_id || '').trim().toUpperCase();
    const arrivalId = String(body.arrival_id || '').trim().toUpperCase();
    const outboundDate = String(body.outbound_date || '').trim();
    const returnDate = body.return_date ? String(body.return_date).trim() : '';
    const tripType = body.trip_type === 'one-way' ? '2' : '1';
    const adults = Number(body.adults ?? 1);
    const travelClass = Number(body.travel_class ?? 1);

    if (!isValidAirportOrKg(departureId)) {
      return jsonResponse(
        { error: 'Please provide a valid 3-letter departure airport IATA code (e.g., LHR, JFK, DEL).' },
        400
      );
    }
    if (!isValidAirportOrKg(arrivalId)) {
      return jsonResponse(
        { error: 'Please provide a valid 3-letter arrival airport IATA code (e.g., HND, CDG, DXB).' },
        400
      );
    }
    if (departureId === arrivalId) {
      return jsonResponse(
        { error: 'Departure and arrival airports must be different.' },
        400
      );
    }
    if (!isValidDate(outboundDate)) {
      return jsonResponse({ error: 'Outbound date must use YYYY-MM-DD format.' }, 400);
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    if (outboundDate < todayIso) {
      return jsonResponse({ error: 'Outbound date cannot be in the past.' }, 400);
    }
    if (tripType === '1') {
      if (!isValidDate(returnDate)) {
        return jsonResponse({ error: 'Return date is required for round-trip searches.' }, 400);
      }
      if (returnDate < outboundDate) {
        return jsonResponse({ error: 'Return date must be on or after outbound date.' }, 400);
      }
    }
    if (!Number.isInteger(adults) || adults < 1 || adults > 9) {
      return jsonResponse({ error: 'Passenger count must be between 1 and 9.' }, 400);
    }
    if (![1, 2, 3, 4].includes(travelClass)) {
      return jsonResponse({ error: 'Invalid travel class selection.' }, 400);
    }

    params.set('departure_id', departureId);
    params.set('arrival_id', arrivalId);
    params.set('outbound_date', outboundDate);
    params.set('type', tripType);
    params.set('adults', String(adults));
    params.set('travel_class', String(travelClass));
    if (tripType === '1' && returnDate) {
      params.set('return_date', returnDate);
    }

    if (mode === 'returns') {
      const departureToken = String(body.departure_token || '').trim();
      if (!departureToken || departureToken.length > 2000) {
        return jsonResponse({ error: 'Valid departure_token is required for return flights.' }, 400);
      }
      params.set('departure_token', departureToken);
      cacheKey = `ret:${departureId}:${arrivalId}:${outboundDate}:${returnDate}:${adults}:${travelClass}:${currency}:${departureToken.slice(-48)}`;
    } else {
      cacheKey = `srch:${departureId}:${arrivalId}:${outboundDate}:${returnDate || 'ow'}:${tripType}:${adults}:${travelClass}:${currency}`;
    }
  } else if (mode === 'booking') {
    const bookingToken = String(body.booking_token || '').trim();
    const departureId = String(body.departure_id || '').trim().toUpperCase();
    const arrivalId = String(body.arrival_id || '').trim().toUpperCase();
    const outboundDate = String(body.outbound_date || '').trim();
    const returnDate = body.return_date ? String(body.return_date).trim() : '';
    const tripType =
      body.trip_type === 'one-way'
        ? '2'
        : body.trip_type === 'round-trip'
        ? '1'
        : isValidDate(returnDate)
        ? '1'
        : '2';

    if (!bookingToken || bookingToken.length > 3000) {
      return jsonResponse({ error: 'Valid booking_token is required.' }, 400);
    }
    if (tripType === '1' && !isValidDate(returnDate)) {
      return jsonResponse(
        { error: 'Return date is required for round-trip booking options.' },
        400
      );
    }
    params.set('booking_token', bookingToken);
    params.set('type', tripType);
    if (isValidAirportOrKg(departureId)) params.set('departure_id', departureId);
    if (isValidAirportOrKg(arrivalId)) params.set('arrival_id', arrivalId);
    if (isValidDate(outboundDate)) params.set('outbound_date', outboundDate);
    if (tripType === '1' && isValidDate(returnDate)) {
      params.set('return_date', returnDate);
    }
    cacheKey = `book:${tripType}:${currency}:${bookingToken.slice(-64)}`;
  } else {
    return jsonResponse({ error: 'Unsupported flight search mode.' }, 400);
  }

  // Check cache first (saves SerpApi quota without charging rate limit)
  if (serviceClient && cacheKey) {
    try {
      const { data: cached } = await serviceClient
        .from('flight_search_cache')
        .select('payload, retrieved_at, expires_at')
        .eq('cache_key', cacheKey)
        .maybeSingle();

      if (cached && new Date(cached.expires_at).getTime() > Date.now()) {
        return jsonResponse({
          ...(cached.payload as Record<string, unknown>),
          retrievedAt: cached.retrieved_at,
          cached: true,
        });
      }
    } catch {
      // Ignore cache read failure
    }
  }

  // Check per-user/IP rate limit only on live SerpApi requests
  const rateCheck = await checkRateLimit(serviceClient, 'flight-search', subject);
  if (!rateCheck.allowed) {
    return jsonResponse(
      {
        error: `Flight search quota reached (${RATE_LIMIT_MAX} live searches per ${rateCheck.retryAfter}). Cached searches remain available.`,
        code: 'RATE_LIMITED',
      },
      429
    );
  }

  try {
    const response = await fetch(`https://serpapi.com/search.json?${params.toString()}`);
    const data = (await response.json()) as Record<string, unknown>;

    if (!response.ok || data.error) {
      const apiErr =
        typeof data.error === 'string'
          ? data.error
          : `Flight provider returned HTTP ${response.status}.`;
      return jsonResponse({ error: apiErr, code: 'PROVIDER_ERROR' }, response.ok ? 502 : response.status);
    }

    const retrievedAt = new Date().toISOString();
    const searchMeta = (data.search_metadata || {}) as Record<string, unknown>;
    const googleFlightsUrl =
      typeof searchMeta.google_flights_url === 'string' &&
      /^https?:\/\//i.test(searchMeta.google_flights_url)
        ? searchMeta.google_flights_url
        : null;

    let payload: Record<string, unknown>;

    if (mode === 'booking') {
      payload = {
        mode: 'booking',
        currency,
        bookingOptions: normalizeBookingOptions(data),
        googleFlightsUrl,
      };
    } else {
      const best = Array.isArray(data.best_flights)
        ? (data.best_flights as Array<Record<string, unknown>>).map((f, i) =>
            normalizeFlightOption(f, 'best', i)
          )
        : [];
      const other = Array.isArray(data.other_flights)
        ? (data.other_flights as Array<Record<string, unknown>>).map((f, i) =>
            normalizeFlightOption(f, 'other', i)
          )
        : [];

      const priceInsights = data.price_insights
        ? {
            lowestPrice:
              typeof (data.price_insights as Record<string, unknown>).lowest_price === 'number'
                ? (data.price_insights as Record<string, unknown>).lowest_price
                : null,
            priceLevel:
              typeof (data.price_insights as Record<string, unknown>).price_level === 'string'
                ? (data.price_insights as Record<string, unknown>).price_level
                : null,
          }
        : null;

      payload = {
        mode,
        currency,
        flights: [...best, ...other],
        priceInsights,
        googleFlightsUrl,
      };
    }

    // Best-effort cache write (awaited inside try/catch for Deno isolate safety)
    if (serviceClient && cacheKey) {
      try {
        await serviceClient
          .from('flight_search_cache')
          .upsert(
            {
              cache_key: cacheKey,
              payload,
              retrieved_at: retrievedAt,
              expires_at: new Date(Date.now() + CACHE_TTL_MS).toISOString(),
            },
            { onConflict: 'cache_key' }
          );
      } catch {
        // Ignore cache write errors so flight results still return
      }
    }

    return jsonResponse({
      ...payload,
      retrievedAt,
      cached: false,
    });
  } catch (err) {
    console.error('flight-search upstream error');
    return jsonResponse(
      {
        error: err instanceof Error ? err.message : 'Unable to reach flight search provider.',
        code: 'UPSTREAM_FAILURE',
      },
      502
    );
  }
});
