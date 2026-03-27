'use client';

import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollArea }  from '@/components/ui/scroll-area';
import ConceptPill     from '@/components/learn/ConceptPill';
import { cn }          from '@/lib/utils';
import type { AskJsonResponse, ConceptTag } from '@/lib/mistral';

// ─── Props ────────────────────────────────────────────────────────────────────

export interface AnswerStreamProps {
  /** Current accumulated answer text (built token-by-token by useStream) */
  text:        string;
  /** True while the SSE stream is still open */
  isStreaming: boolean;
  /** Error message from the stream, if any */
  error:       string | null;
  /** Final parsed result from `event: result` — must be non-null to show concepts */
  result:      AskJsonResponse | null;
  /** Callback when a concept pill is clicked (triggers recursive query) */
  onConceptClick: (term: string) => void;
}

// ─── Thinking indicator ───────────────────────────────────────────────────────

function ThinkingDots() {
  return (
    <div
      className="flex items-center gap-1.5 py-2"
      aria-label="AI is thinking"
      role="status"
    >
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-2 w-2 rounded-full bg-purple-400"
          animate={{ scale: [1, 1.5, 1], opacity: [0.4, 1, 0.4] }}
          transition={{
            duration:   0.9,
            repeat:     Infinity,
            delay:      i * 0.18,
            ease:       'easeInOut',
          }}
        />
      ))}
      <span className="ml-2 text-sm text-muted-foreground animate-pulse">
        Thinking…
      </span>
    </div>
  );
}

// ─── Blinking cursor ──────────────────────────────────────────────────────────

function Cursor() {
  return (
    <motion.span
      className="inline-block w-[2px] h-[1.1em] bg-purple-400 ml-0.5 align-middle"
      animate={{ opacity: [1, 0, 1] }}
      transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
      aria-hidden
    />
  );
}

// ─── Concept pills section ────────────────────────────────────────────────────

function ConceptSection({
  concepts,
  analogies,
  onConceptClick,
}: {
  concepts:       ConceptTag[];
  analogies:      string;
  onConceptClick: (term: string) => void;
}) {
  const sorted = [...concepts].sort((a, b) => a.difficulty - b.difficulty);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0  }}
      transition={{ duration: 0.4, delay: 0.15, ease: 'easeOut' }}
      className="mt-6 space-y-4"
    >
      {/* Divider */}
      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-gradient-to-r from-border to-transparent" />
        <span className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground/60">
          Explore Next
        </span>
        <div className="h-px flex-1 bg-gradient-to-l from-border to-transparent" />
      </div>

      {/* Pills */}
      <div className="flex flex-wrap gap-2">
        {sorted.map((concept, i) => (
          <ConceptPill
            key={concept.term}
            term={concept.term}
            difficulty={concept.difficulty}
            reason={concept.reason}
            index={i}
            onClick={onConceptClick}
          />
        ))}
      </div>

      {/* Analogy block */}
      {analogies && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4, ease: 'easeOut' }}
          className="flex gap-3 rounded-xl border border-teal-500/20 bg-teal-500/5 px-4 py-3"
        >
          <span className="text-teal-400 text-lg leading-none select-none shrink-0 mt-0.5">
            💡
          </span>
          <div>
            <p className="text-2xs font-semibold uppercase tracking-widest text-teal-500/70 mb-1">
              Analogy
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">{analogies}</p>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

// ─── Empty placeholder ────────────────────────────────────────────────────────

function EmptyPlaceholder() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 text-center select-none">
      {/* Animated ghost lines */}
      <div className="w-full max-w-md space-y-2.5 opacity-15">
        {[75, 90, 60, 80, 50].map((w, i) => (
          <motion.div
            key={i}
            className="h-2.5 rounded-full bg-muted"
            style={{ width: `${w}%`, marginLeft: i % 2 === 0 ? 0 : 'auto' }}
            animate={{ opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.25, ease: 'easeInOut' }}
          />
        ))}
      </div>
      <p className="text-sm text-muted-foreground/40 mt-2">
        Your answer will stream here…
      </p>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

/**
 * AnswerStream — renders the progressive Mistral response from useStream.
 *
 * States:
 *  1. Empty     — no query yet; shows animated ghost placeholder
 *  2. Thinking  — isStreaming && text === '' → 3-dot pulsing indicator
 *  3. Streaming — text accumulates with blinking cursor at the end
 *  4. Complete  — text shown in full + ConceptPill row + analogy block
 *  5. Error     — red error banner with message
 */
export default function AnswerStream({
  text,
  isStreaming,
  error,
  result,
  onConceptClick,
}: AnswerStreamProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom while streaming
  useEffect(() => {
    if (isStreaming && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [text, isStreaming]);

  const isEmpty    = !text && !isStreaming && !error;
  const isThinking = isStreaming && text.length === 0;
  const hasContent = text.length > 0;
  const isDone     = !isStreaming && hasContent && !error;

  return (
    <ScrollArea className="h-full px-8 py-6">
      <div ref={scrollRef} className="max-w-3xl mx-auto">

        {/* ── State 1: Empty ─────────────────────────────────────────────────── */}
        <AnimatePresence mode="wait">
          {isEmpty && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <EmptyPlaceholder />
            </motion.div>
          )}

          {/* ── State 2 + 3: Thinking / Streaming ─────────────────────────────── */}
          {(isThinking || hasContent) && (
            <motion.div
              key="content"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1,  y: 0  }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            >
              {/* Thinking dots — only while no text has arrived yet */}
              <AnimatePresence>
                {isThinking && (
                  <motion.div
                    key="thinking"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ThinkingDots />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Answer text */}
              <AnimatePresence>
                {hasContent && (
                  <motion.div
                    key="answer"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.25 }}
                  >
                    {/* Source label */}
                    <div className="flex items-center gap-2 mb-4">
                      <div className="h-5 w-5 rounded-md bg-gradient-to-br from-purple-500 to-teal-500
                                      flex items-center justify-center shrink-0">
                        <span className="text-[9px] font-black text-white">R+</span>
                      </div>
                      <span className="text-xs font-semibold text-muted-foreground">
                        RUE+ Answer
                        {isStreaming && (
                          <span className="ml-2 text-purple-400/70 animate-pulse">
                            · Streaming
                          </span>
                        )}
                      </span>
                    </div>

                    {/* Answer body */}
                    <p
                      className={cn(
                        'text-base text-foreground leading-[1.85] font-light',
                        'whitespace-pre-wrap break-words',
                      )}
                    >
                      {text}
                      {/* Blinking cursor only while streaming */}
                      {isStreaming && <Cursor />}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ── State 4: Concepts + Analogy (stream complete) ──────────────── */}
              <AnimatePresence>
                {isDone && result && result.concepts.length > 0 && (
                  <ConceptSection
                    concepts={result.concepts}
                    analogies={result.analogies}
                    onConceptClick={onConceptClick}
                  />
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {/* ── State 5: Error ─────────────────────────────────────────────────── */}
          {error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0   }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="flex gap-3 rounded-xl border border-red-500/25 bg-red-500/8
                         px-5 py-4"
              role="alert"
            >
              <span className="text-red-400 text-lg shrink-0 select-none">⚠</span>
              <div>
                <p className="text-sm font-semibold text-red-400 mb-0.5">Stream error</p>
                <p className="text-xs text-muted-foreground">{error}</p>
                <p className="text-xs text-muted-foreground/50 mt-1">
                  Check your MISTRAL_API_KEY in .env.local and retry.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </ScrollArea>
  );
}
