import { NextRequest } from 'next/server';
import {
  getMistralClient,
  buildAskSystemPrompt,
  extractJson,
  isAskJsonResponse,
  makeApiError,
  withRetry,
  type AskRequestBody,
  type AskJsonResponse,
  MISTRAL_MODEL,
} from '@/lib/mistral';

// ─── Route config ─────────────────────────────────────────────────────────────

export const runtime = 'nodejs';       // required for streaming
export const dynamic = 'force-dynamic';

// ─── SSE helpers ──────────────────────────────────────────────────────────────

const enc = new TextEncoder();

function sseEvent(event: string, data: unknown): Uint8Array {
  return enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function sseDone(): Uint8Array {
  return enc.encode('event: done\ndata: [DONE]\n\n');
}

// ─── POST /api/ask ────────────────────────────────────────────────────────────
/**
 * Streaming endpoint for the /learn page.
 *
 * Request:  POST { query, depth, exploredConcepts }
 * Response: text/event-stream
 *
 * SSE events emitted:
 *   event: token   data: { token: string }          — one per streamed chunk
 *   event: result  data: AskJsonResponse             — final parsed JSON
 *   event: error   data: { error: string }           — on failure
 *   event: done    data: [DONE]                      — always last
 */
export async function POST(req: NextRequest): Promise<Response> {
  // ── Parse & validate body ──────────────────────────────────────────────────
  let body: AskRequestBody;
  try {
    body = (await req.json()) as AskRequestBody;
  } catch {
    return makeApiError('Invalid JSON body', 400, 'INVALID_BODY');
  }

  const { query, depth = 2, exploredConcepts = [] } = body;

  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    return makeApiError('query is required and must be a non-empty string', 400, 'MISSING_QUERY');
  }
  if (depth < 1 || depth > 5) {
    return makeApiError('depth must be between 1 and 5', 400, 'INVALID_DEPTH');
  }

  const debug = process.env.MISTRAL_DEBUG === 'true';

  // ── Build messages ─────────────────────────────────────────────────────────
  const systemPrompt = buildAskSystemPrompt(depth, exploredConcepts);
  const messages = [
    { role: 'system' as const, content: systemPrompt },
    { role: 'user'   as const, content: query.trim() },
  ];

  if (debug) {
    console.log('[/api/ask] Request:', { query, depth, exploredConcepts });
  }

  // ── Build ReadableStream ───────────────────────────────────────────────────
  const stream = new ReadableStream({
    async start(controller) {
      let accumulated = '';

      try {
        // withRetry wraps only the stream *creation* — not iteration
        const chatStreamRaw = await withRetry(
          async () => getMistralClient().chatStream({ model: MISTRAL_MODEL, messages }),
          { maxAttempts: 3, baseDelayMs: 500 },
        );
        // Mistral v0.4 returns unknown — cast to iterable
        const chatStream = chatStreamRaw as AsyncIterable<{
          choices?: { delta?: { content?: string } }[];
        }>;

        // ── Token pass-through ───────────────────────────────────────────────
        for await (const chunk of chatStream) {
          const token = chunk.choices?.[0]?.delta?.content ?? '';
          if (!token) continue;

          accumulated += token;

          // Emit each token so the frontend can render progressive text
          controller.enqueue(sseEvent('token', { token }));
        }

        if (debug) {
          console.log('[/api/ask] Raw Mistral output:', accumulated);
        }

        // ── Parse accumulated JSON ───────────────────────────────────────────
        const parsed = extractJson<AskJsonResponse>(accumulated);

        if (parsed && isAskJsonResponse(parsed)) {
          controller.enqueue(sseEvent('result', parsed));
        } else {
          // Fallback: wrap raw text if Mistral didn't return valid JSON
          console.warn('[/api/ask] Could not parse JSON — falling back to raw text');
          const fallback: AskJsonResponse = {
            answer:    accumulated,
            concepts:  [],
            analogies: '',
          };
          controller.enqueue(sseEvent('result', fallback));
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Mistral stream failed unexpectedly';
        console.error('[/api/ask] Error:', message);
        controller.enqueue(sseEvent('error', { error: message }));
      } finally {
        controller.enqueue(sseDone());
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type':  'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection':    'keep-alive',
      'X-Accel-Buffering': 'no',         // prevent nginx from buffering SSE
    },
  });
}
