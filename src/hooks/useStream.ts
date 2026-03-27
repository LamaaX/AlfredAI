'use client';

import { useState, useCallback, useRef } from 'react';
import type { AskJsonResponse } from '@/lib/mistral';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface StreamState {
  /** Accumulated answer text from `event: token` SSE frames */
  text:        string;
  /** True from fetch start until `event: done` */
  isStreaming: boolean;
  /** Set on `event: error` or network failure */
  error:       string | null;
  /** Populated once the final `event: result` frame is received */
  result:      AskJsonResponse | null;
}

export interface StreamOptions {
  url:  string;
  body: Record<string, unknown>;
}

export interface UseStreamReturn extends StreamState {
  /** Call to begin a new stream. Resets all state first. */
  startStream: (opts: StreamOptions) => Promise<void>;
  /** Manually abort an in-progress stream */
  abort: () => void;
  /** Reset state back to initial */
  reset: () => void;
}

// ─── SSE line parser ──────────────────────────────────────────────────────────

interface SseEvent {
  event: string;
  data:  string;
}

/**
 * Parse a raw SSE chunk (may contain multiple events separated by `\n\n`)
 * into discrete {event, data} pairs.
 */
function parseSseChunk(raw: string): SseEvent[] {
  const events: SseEvent[] = [];
  // Each SSE event is delimited by a blank line
  const blocks = raw.split(/\n\n+/);

  for (const block of blocks) {
    if (!block.trim()) continue;

    let event = 'message';
    let data  = '';

    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) {
        event = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        data  = line.slice(5).trim();
      }
    }

    if (data) events.push({ event, data });
  }

  return events;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

const INITIAL_STATE: StreamState = {
  text:        '',
  isStreaming: false,
  error:       null,
  result:      null,
};

/**
 * useStream — consumes a Server-Sent Events response from `/api/ask`.
 *
 * SSE protocol expected:
 *   event: token   data: {"token":"<chunk>"}
 *   event: result  data: {"answer":…,"concepts":…,"analogies":…}
 *   event: error   data: {"error":"<message>"}
 *   event: done    data: [DONE]
 *
 * Usage:
 * ```ts
 * const { text, isStreaming, result, startStream } = useStream();
 * await startStream({ url: '/api/ask', body: { query, depth, exploredConcepts } });
 * ```
 */
export function useStream(): UseStreamReturn {
  const [state, setState] = useState<StreamState>(INITIAL_STATE);
  const abortRef          = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setState(INITIAL_STATE);
  }, []);

  const abort = useCallback(() => {
    abortRef.current?.abort();
    setState((s) => ({ ...s, isStreaming: false }));
  }, []);

  const startStream = useCallback(async ({ url, body }: StreamOptions) => {
    // Abort any in-progress stream
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    // Reset to fresh streaming state
    setState({ text: '', isStreaming: true, error: null, result: null });

    try {
      const res = await fetch(url, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(body),
        signal:  controller.signal,
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        throw new Error((errJson as { error?: string }).error ?? `HTTP ${res.status}`);
      }

      if (!res.body) {
        throw new Error('Response has no readable body');
      }

      // ── Consume the ReadableStream ─────────────────────────────────────────
      const reader  = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let   buffer  = '';        // accumulate partial SSE chunks

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // SSE events are separated by \n\n — only process complete frames
        const boundary   = buffer.lastIndexOf('\n\n');
        if (boundary === -1) continue;

        const toProcess  = buffer.slice(0, boundary + 2);
        buffer           = buffer.slice(boundary + 2);

        const sseEvents  = parseSseChunk(toProcess);

        for (const { event, data } of sseEvents) {
          if (event === 'done' || data === '[DONE]') {
            setState((s) => ({ ...s, isStreaming: false }));
            return;
          }

          if (event === 'token') {
            let token = '';
            try { token = (JSON.parse(data) as { token: string }).token; } catch { /* skip */ }
            if (token) {
              setState((s) => ({ ...s, text: s.text + token }));
            }
          }

          if (event === 'result') {
            try {
              const result = JSON.parse(data) as AskJsonResponse;
              // Use result.answer as the canonical text (overrides accumulated tokens)
              setState((s) => ({
                ...s,
                text:   result.answer ?? s.text,
                result,
                isStreaming: false,
              }));
            } catch { /* malformed JSON — keep accumulated text */ }
          }

          if (event === 'error') {
            let message = 'Stream error';
            try { message = (JSON.parse(data) as { error: string }).error; } catch { /* skip */ }
            setState((s) => ({ ...s, error: message, isStreaming: false }));
            return;
          }
        }
      }

      // Stream ended without explicit done event
      setState((s) => ({ ...s, isStreaming: false }));

    } catch (err) {
      if ((err as { name?: string }).name === 'AbortError') {
        // User-initiated abort — not an error
        setState((s) => ({ ...s, isStreaming: false }));
        return;
      }
      const message = err instanceof Error ? err.message : 'Unknown stream error';
      console.error('[useStream]', message);
      setState((s) => ({ ...s, error: message, isStreaming: false }));
    }
  }, []);

  return { ...state, startStream, abort, reset };
}
