import { NextRequest } from 'next/server';
import {
  getMistralClient,
  buildQuizSystemPrompt,
  extractJson,
  isQuizResponse,
  makeApiError,
  withRetry,
  type QuizRequestBody,
  type QuizResponse,
  MISTRAL_MODEL,
} from '@/lib/mistral';

// ─── Route config ─────────────────────────────────────────────────────────────

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// ─── POST /api/quiz ───────────────────────────────────────────────────────────
/**
 * Generates a single MCQ question for a given concept.
 * Non-streaming — waits for the full Mistral response before returning.
 *
 * Request:  POST { concept: string, context: string }
 * Response: QuizResponse | RueApiError
 */
export async function POST(req: NextRequest): Promise<Response> {
  // ── Parse & validate body ──────────────────────────────────────────────────
  let body: QuizRequestBody;
  try {
    body = (await req.json()) as QuizRequestBody;
  } catch {
    return makeApiError('Invalid JSON body', 400, 'INVALID_BODY');
  }

  const { concept, context } = body;

  if (!concept || typeof concept !== 'string' || concept.trim().length === 0) {
    return makeApiError('concept is required', 400, 'MISSING_CONCEPT');
  }
  if (!context || typeof context !== 'string') {
    return makeApiError('context is required (pass the answer text from /api/ask)', 400, 'MISSING_CONTEXT');
  }

  // ── Build messages ─────────────────────────────────────────────────────────
  const systemPrompt = buildQuizSystemPrompt();
  const userPrompt   =
    `Concept to test: "${concept.trim()}"\n\nContext (use this to craft the question):\n${context.slice(0, 1500)}`;

  const messages = [
    { role: 'system' as const, content: systemPrompt },
    { role: 'user'   as const, content: userPrompt   },
  ];

  // ── Call Mistral (non-streaming, with retry) ───────────────────────────────
  let rawContent: string;
  try {
    const chatResponseRaw = await withRetry(
      () =>
        getMistralClient().chat({
          model:       MISTRAL_MODEL,
          messages,
          temperature: 0.4,
          maxTokens:   600,
        }),
      { maxAttempts: 3, baseDelayMs: 500 },
    );
    // Mistral v0.4 returns unknown — cast to typed shape
    const chatResponse = chatResponseRaw as {
      choices?: { message?: { content?: string } }[];
    };

    rawContent = chatResponse.choices?.[0]?.message?.content ?? '';
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Mistral request failed';
    console.error('[/api/quiz] Mistral error:', message);
    return makeApiError(message, 502, 'MISTRAL_ERROR');
  }

  if (process.env.MISTRAL_DEBUG === 'true') {
    console.log('[/api/quiz] Raw Mistral output:', rawContent);
  }

  // ── Parse response ────────────────────────────────────────────────────────
  const parsed = extractJson<QuizResponse>(rawContent);

  if (!parsed || !isQuizResponse(parsed)) {
    console.error('[/api/quiz] Failed to parse quiz JSON. Raw:', rawContent);
    return makeApiError(
      'Mistral returned an invalid quiz format. Please retry.',
      500,
      'INVALID_QUIZ_FORMAT',
    );
  }

  // ── Validate options ──────────────────────────────────────────────────────
  const validKeys = ['A', 'B', 'C', 'D'];
  const hasAllOptions = validKeys.every((k) =>
    parsed.options.some((o) => o.key === k),
  );

  if (!hasAllOptions || !validKeys.includes(parsed.correct)) {
    return makeApiError(
      'Quiz response has malformed options or invalid correct key.',
      500,
      'MALFORMED_QUIZ_OPTIONS',
    );
  }

  return Response.json(parsed satisfies QuizResponse, { status: 200 });
}
