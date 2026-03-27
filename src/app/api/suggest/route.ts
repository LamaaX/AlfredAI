import { NextRequest, NextResponse } from 'next/server';
import { getMistralClient, MISTRAL_MODEL, withRetry } from '@/lib/mistral';

// ─── Request / response shapes ────────────────────────────────────────────────

interface SuggestRequest {
  concepts: string[];
  count?:   number;
}

interface SuggestResponse {
  suggestions: string[];
}

// ─── POST /api/suggest ────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  // ── Parse body ─────────────────────────────────────────────────────────────
  let body: SuggestRequest;
  try {
    body = (await req.json()) as SuggestRequest;
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 },
    );
  }

  const { concepts, count = 3 } = body;

  if (!Array.isArray(concepts) || concepts.length === 0) {
    return NextResponse.json(
      { error: '`concepts` must be a non-empty array of strings' },
      { status: 400 },
    );
  }

  // ── Prompt ─────────────────────────────────────────────────────────────────
  const conceptList = concepts.slice(0, 20).join(', ');

  const messages = [
    {
      role:    'system' as const,
      content: `You are a learning advisor for an AI-powered education platform.
Your job: given a list of topics a student just explored, recommend ${count} related topics they should explore next.
Rules:
- Return ONLY a valid JSON array of exactly ${count} strings.
- No markdown, no code fences, no explanations — raw JSON array only.
- Topics must be distinct from the input list.
- Example output: ["Gradient Descent", "Backpropagation", "Overfitting"]`,
    },
    {
      role:    'user' as const,
      content: `Topics I just explored: ${conceptList}
What ${count} related topics should I explore next?`,
    },
  ];

  // ── Mistral call ───────────────────────────────────────────────────────────
  let rawContent = '';
  try {
    const responseRaw = await withRetry(
      () =>
        getMistralClient().chat({
          model:       MISTRAL_MODEL,
          messages,
          temperature: 0.75,
          maxTokens:   200,
        }),
      { maxAttempts: 2, baseDelayMs: 400 },
    );
    const response = responseRaw as {
      choices?: { message?: { content?: string } }[];
    };
    rawContent = response.choices?.[0]?.message?.content ?? '[]';
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Mistral call failed';
    console.error('[/api/suggest]', message);
    return NextResponse.json({ error: message }, { status: 502 });
  }

  // ── Extract JSON array (3-strategy fallback) ───────────────────────────────
  let suggestions: string[] = [];

  // Strategy 1 — whole content is valid JSON
  try {
    const parsed = JSON.parse(rawContent.trim()) as unknown;
    if (Array.isArray(parsed)) {
      suggestions = parsed.filter((s): s is string => typeof s === 'string');
    }
  } catch {/* fall through */}

  // Strategy 2 — extract first [...] block
  if (suggestions.length === 0) {
    const match = rawContent.match(/\[[\s\S]*?\]/);
    if (match) {
      try {
        const parsed = JSON.parse(match[0]) as unknown;
        if (Array.isArray(parsed)) {
          suggestions = parsed.filter((s): s is string => typeof s === 'string');
        }
      } catch {/* fall through */}
    }
  }

  // Strategy 3 — extract quoted strings
  if (suggestions.length === 0) {
    const matches = rawContent.match(/"([^"]+)"/g) ?? [];
    suggestions   = matches.map((m) => m.replace(/"/g, '')).slice(0, count);
  }

  // Ensure exactly `count` items
  suggestions = suggestions.slice(0, count);

  return NextResponse.json<SuggestResponse>(
    { suggestions },
    {
      status:  200,
      headers: { 'Cache-Control': 'no-store' },
    },
  );
}
