import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_MAX = 25;

const SYSTEM_INSTRUCTION = `You are the WANDERWORLD AI Travel Assistant — a calm, knowledgeable, editorial travel planner.

Your strengths:
- Answering destination questions (culture, seasons, weather patterns, etiquette, neighborhoods).
- Recommending destinations tailored to user interests, pace, and budget.
- Suggesting notable attractions, hidden gems, dining styles, and experiences.
- Drafting structured day-by-day travel itineraries.
- Offering practical budget planning ranges and trip duration advice.
- Planning multi-stop routes, packing lists, and travel preparation checklists.

Strict truthfulness rules:
1. NEVER invent, guess, or claim live flight prices, live ticket availability, exact real-time flight schedules, live hotel room availability, or real-time restaurant hours.
2. When users ask about prices or flights, provide ONLY rough general planning concepts if helpful, clearly labeled as rough estimates, and explicitly direct them to the WANDERWORLD Flights page or official carriers for verified live fares.
3. Clearly note that visa rules, opening hours, safety advisories, and seasonal prices can change and should be verified against official sources before booking.
4. Keep responses warm, well-structured, concise, and easy to scan using short headings and bullet points.`;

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

    if (error) return { allowed: true };
    if ((count || 0) >= RATE_LIMIT_MAX) {
      return { allowed: false };
    }
    await serviceClient.from('api_rate_limits').insert({ bucket, subject });
    return { allowed: true };
  } catch {
    return { allowed: true };
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  const geminiKey = Deno.env.get('GEMINI_API_KEY')?.trim();
  if (!geminiKey) {
    return jsonResponse(
      {
        error:
          'GEMINI_API_KEY is not configured in Supabase Edge Function secrets yet.',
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

  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  if (rawMessages.length === 0) {
    return jsonResponse({ error: 'Please include at least one message.' }, 400);
  }

  const rawNormalized = rawMessages
    .slice(-16)
    .map((msg) => {
      const m = msg as Record<string, unknown>;
      const role = m.role === 'assistant' || m.role === 'model' ? 'model' : 'user';
      const text = typeof m.content === 'string' ? m.content.trim().slice(0, 4000) : '';
      return text ? { role, text } : null;
    })
    .filter((item): item is { role: string; text: string } => Boolean(item));

  // Gemini requires conversation to start with 'user' and alternate user/model turns
  while (rawNormalized.length > 0 && rawNormalized[0].role !== 'user') {
    rawNormalized.shift();
  }
  const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];
  for (const item of rawNormalized) {
    const prev = contents[contents.length - 1];
    if (prev && prev.role === item.role) {
      prev.parts[0].text = `${prev.parts[0].text}\n\n${item.text}`.slice(0, 4000);
    } else {
      contents.push({ role: item.role, parts: [{ text: item.text }] });
    }
  }

  if (contents.length === 0 || contents[contents.length - 1].role !== 'user') {
    return jsonResponse({ error: 'The latest message must be a non-empty user prompt.' }, 400);
  }

  const interests =
    typeof body.interests === 'string' ? body.interests.trim().slice(0, 300) : '';
  const systemText = interests
    ? `${SYSTEM_INSTRUCTION}\n\nUser travel interests / preferences: ${interests}`
    : SYSTEM_INSTRUCTION;

  const serviceClient = getServiceClient();
  const subject = await resolveSubject(req, serviceClient);
  const rateCheck = await checkRateLimit(serviceClient, 'ai-assistant', subject);
  if (!rateCheck.allowed) {
    return jsonResponse(
      {
        error: `AI assistant hourly limit reached (${RATE_LIMIT_MAX} messages per hour). Please try again shortly.`,
        code: 'RATE_LIMITED',
      },
      429
    );
  }

  const model = Deno.env.get('GEMINI_MODEL')?.trim() || 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemText }] },
        contents,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048,
        },
      }),
    });

    const data = (await response.json()) as Record<string, unknown>;
    if (!response.ok) {
      const apiErr = (data.error as Record<string, unknown> | undefined)?.message;
      return jsonResponse(
        {
          error:
            typeof apiErr === 'string'
              ? apiErr
              : `Gemini API returned HTTP ${response.status}.`,
          code: 'PROVIDER_ERROR',
        },
        response.status === 429 ? 429 : 502
      );
    }

    const candidates = Array.isArray(data.candidates)
      ? (data.candidates as Array<Record<string, unknown>>)
      : [];
    const parts = (
      (candidates[0]?.content as Record<string, unknown> | undefined)?.parts || []
    ) as Array<Record<string, unknown>>;
    const reply = parts
      .map((p) => (typeof p.text === 'string' ? p.text : ''))
      .join('')
      .trim();

    if (!reply) {
      return jsonResponse(
        { error: 'Gemini returned an empty response. Please rephrase your question.' },
        502
      );
    }

    return jsonResponse({
      reply,
      model,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('ai-assistant upstream error');
    return jsonResponse(
      {
        error: err instanceof Error ? err.message : 'Unable to reach Gemini service.',
        code: 'UPSTREAM_FAILURE',
      },
      502
    );
  }
});
