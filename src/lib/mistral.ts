// ═══════════════════════════════════════════════════════════════════════════
//  RUE+ — Mistral AI Service Layer
//  Typed client singleton + retry logic + all request/response interfaces
// ═══════════════════════════════════════════════════════════════════════════

import MistralClient from '@mistralai/mistralai';
import { MISTRAL_MODEL } from '@/lib/constants';

// ─── Singleton ────────────────────────────────────────────────────────────────

function createMistralClient(): MistralClient {
  const key = process.env.MISTRAL_API_KEY;
  if (!key) {
    throw new Error(
      '[RUE+] MISTRAL_API_KEY is not set. ' +
      'Add it to .env.local before starting the dev server.',
    );
  }
  return new MistralClient(key);
}

// Lazy singleton — only instantiated when first called (server-side only).
let _client: MistralClient | null = null;
export function getMistralClient(): MistralClient {
  if (!_client) _client = createMistralClient();
  return _client;
}

// ─── Typed message shapes ─────────────────────────────────────────────────────

export type MistralRole = 'system' | 'user' | 'assistant';

export interface MistralMessage {
  role:    MistralRole;
  content: string;
}

// ─── /api/ask ─────────────────────────────────────────────────────────────────

export interface AskRequestBody {
  query:            string;
  depth:            number;             // 1–5
  exploredConcepts: string[];
}

export interface ConceptTag {
  term:       string;
  difficulty: 1 | 2 | 3;              // 1 = easy, 3 = advanced
  reason:     string;                  // why this term matters
}

export interface AskJsonResponse {
  answer:    string;
  concepts:  ConceptTag[];
  analogies: string;
}

/** Validates that a parsed object matches AskJsonResponse */
export function isAskJsonResponse(v: unknown): v is AskJsonResponse {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.answer    === 'string' &&
    Array.isArray(o.concepts)       &&
    typeof o.analogies === 'string'
  );
}

/** Build the system prompt for the /ask route */
export function buildAskSystemPrompt(
  depth: number,
  exploredConcepts: string[],
): string {
  const depthLabel = ['', 'surface', 'beginner', 'intermediate', 'advanced', 'expert'][depth] ?? 'intermediate';
  const priorCtx   = exploredConcepts.length
    ? `The user has already explored: ${exploredConcepts.join(', ')}.`
    : 'This is the user\'s first question.';

  return `You are RUE+ (Recursive Understanding Engine Plus), an expert AI tutor.
${priorCtx}
Target comprehension depth: ${depthLabel} (${depth}/5).

You MUST respond with a single, valid JSON object — no markdown, no code fences, no extra text.

Schema (strict):
{
  "answer":    "<clear, engaging answer in 3–5 sentences matching the depth level>",
  "concepts":  [{"term": "<key term>", "difficulty": <1|2|3>, "reason": "<why this term matters>"}],
  "analogies": "<one memorable real-world analogy for the concept>"
}

Rules:
- answer: match complexity to depth level ${depth}. Depth 1 = ELI5, depth 5 = PhD-level.
- concepts: extract 2–5 key terms the user should now explore. No duplicates from prior concepts.
- analogies: must be concrete, vivid, and surprising.
- Do NOT include any text outside the JSON object.`;
}

// ─── /api/quiz ────────────────────────────────────────────────────────────────

export interface QuizRequestBody {
  concept: string;
  context: string;          // the answer text that provides context
}

export interface QuizOption {
  key:   'A' | 'B' | 'C' | 'D';
  label: string;
}

export interface QuizResponse {
  question:    string;
  options:     QuizOption[];
  correct:     'A' | 'B' | 'C' | 'D';
  explanation: string;
}

export function isQuizResponse(v: unknown): v is QuizResponse {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.question    === 'string' &&
    Array.isArray(o.options)          &&
    typeof o.correct     === 'string' &&
    typeof o.explanation === 'string'
  );
}

export function buildQuizSystemPrompt(): string {
  return `You are a pedagogical assessment AI for RUE+.
Generate one multiple-choice question that tests genuine conceptual understanding (not trivia).

Respond ONLY with valid JSON — no markdown, no extra text:
{
  "question":    "<the question>",
  "options":     [
    {"key": "A", "label": "<option A>"},
    {"key": "B", "label": "<option B>"},
    {"key": "C", "label": "<option C>"},
    {"key": "D", "label": "<option D>"}
  ],
  "correct":     "<A|B|C|D>",
  "explanation": "<why the correct answer is right and the others are wrong>"
}

Rules:
- Test understanding, not memorisation.
- Distractors must be plausible and common misconceptions.
- explanation must be ≥2 sentences.`;
}

// ─── Retry utility ────────────────────────────────────────────────────────────

interface RetryOptions {
  maxAttempts?: number;         // default: 3
  baseDelayMs?: number;         // default: 400ms
  shouldRetry?: (err: unknown) => boolean;
}

/**
 * withRetry — wraps an async factory with exponential back-off.
 * Attempt 1: immediate
 * Attempt 2: baseDelayMs
 * Attempt 3: baseDelayMs * 2
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const { maxAttempts = 3, baseDelayMs = 400, shouldRetry } = options;

  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;

      const isRetryable = shouldRetry ? shouldRetry(err) : isTransientError(err);
      const isLast      = attempt === maxAttempts;

      if (!isRetryable || isLast) break;

      const delay = baseDelayMs * Math.pow(2, attempt - 1);
      console.warn(`[RUE+/mistral] Attempt ${attempt} failed — retrying in ${delay}ms`, err);
      await sleep(delay);
    }
  }

  throw lastError;
}

function isTransientError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { status?: number; code?: string };
  // Retry on 429 (rate limit), 503 (overload), network errors
  if (e.status === 429 || e.status === 503) return true;
  if (e.code === 'ECONNRESET' || e.code === 'ETIMEDOUT') return true;
  return false;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ─── Safe JSON parse ──────────────────────────────────────────────────────────

/**
 * Attempt to extract and parse a JSON object from a string that may contain
 * extra prose (e.g. if Mistral wraps the JSON in a markdown fence).
 */
export function extractJson<T>(raw: string): T | null {
  // 1. Direct parse
  try { return JSON.parse(raw) as T; } catch { /* fall through */ }

  // 2. Extract from ```json ... ``` fence
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) {
    try { return JSON.parse(fenced[1].trim()) as T; } catch { /* fall through */ }
  }

  // 3. Find first { ... } block
  const firstBrace = raw.indexOf('{');
  const lastBrace  = raw.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      return JSON.parse(raw.slice(firstBrace, lastBrace + 1)) as T;
    } catch { /* fall through */ }
  }

  return null;
}

// ─── Typed API error ──────────────────────────────────────────────────────────

export interface RueApiError {
  error:   string;
  code?:   string;
  status?: number;
}

export function makeApiError(message: string, status = 500, code?: string): Response {
  return Response.json(
    { error: message, code, status } satisfies RueApiError,
    { status },
  );
}

export { MISTRAL_MODEL };
