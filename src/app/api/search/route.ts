import { NextRequest } from 'next/server';
import { makeApiError } from '@/lib/mistral';

// ─── Route config ─────────────────────────────────────────────────────────────

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// ─── Types ────────────────────────────────────────────────────────────────────

interface SearchRequestBody {
  term: string;
}

interface SerperOrganicResult {
  title:   string;
  link:    string;
  snippet: string;
  position?: number;
}

interface SerperResponse {
  organic?: SerperOrganicResult[];
  knowledgeGraph?: {
    title?:       string;
    description?: string;
    imageUrl?:    string;
  };
}

export interface SearchResult {
  title:   string;
  url:     string;
  snippet: string;
}

export interface SearchApiResponse {
  results:     SearchResult[];
  term:        string;
  totalFound:  number;
}

// ─── POST /api/search ─────────────────────────────────────────────────────────
/**
 * Calls Serper (Google Search) to retrieve top 3 results for `term`.
 * Used to enrich agent answers with real-world citations.
 *
 * Request:  POST { term: string }
 * Response: SearchApiResponse
 */
export async function POST(req: NextRequest): Promise<Response> {
  // ── API key guard ──────────────────────────────────────────────────────────
  const serperKey = process.env.SERPER_API_KEY;
  if (!serperKey) {
    return makeApiError(
      'SERPER_API_KEY is not configured. Add it to .env.local.',
      500,
      'MISSING_SERPER_KEY',
    );
  }

  // ── Parse body ────────────────────────────────────────────────────────────
  let body: SearchRequestBody;
  try {
    body = (await req.json()) as SearchRequestBody;
  } catch {
    return makeApiError('Invalid JSON body', 400, 'INVALID_BODY');
  }

  const { term } = body;
  if (!term || typeof term !== 'string' || term.trim().length === 0) {
    return makeApiError('term is required and must be a non-empty string', 400, 'MISSING_TERM');
  }

  // ── Call Serper ────────────────────────────────────────────────────────────
  let serperData: SerperResponse;
  try {
    const serperRes = await fetch('https://google.serper.dev/search', {
      method: 'POST',
      headers: {
        'X-API-KEY':    serperKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q:   term.trim(),
        num: 5,                // request 5, we'll filter down to 3
        gl:  'us',
        hl:  'en',
      }),
      // Next.js fetch cache — do not cache search results
      cache: 'no-store',
    });

    if (!serperRes.ok) {
      const errText = await serperRes.text().catch(() => 'unknown error');
      console.error('[/api/search] Serper error:', serperRes.status, errText);
      return makeApiError(
        `Serper API returned ${serperRes.status}`,
        502,
        'SERPER_UPSTREAM_ERROR',
      );
    }

    serperData = (await serperRes.json()) as SerperResponse;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error calling Serper';
    console.error('[/api/search] Fetch error:', message);
    return makeApiError(message, 502, 'SERPER_NETWORK_ERROR');
  }

  // ── Shape response ────────────────────────────────────────────────────────
  const organic = serperData.organic ?? [];
  const results: SearchResult[] = organic
    .slice(0, 3)
    .map((r) => ({
      title:   r.title   ?? 'Untitled',
      url:     r.link    ?? '',
      snippet: r.snippet ?? '',
    }))
    .filter((r) => r.url.length > 0);   // drop results with no URL

  const payload: SearchApiResponse = {
    results,
    term:       term.trim(),
    totalFound: organic.length,
  };

  if (process.env.MISTRAL_DEBUG === 'true') {
    console.log('[/api/search]', JSON.stringify(payload, null, 2));
  }

  return Response.json(payload, { status: 200 });
}
