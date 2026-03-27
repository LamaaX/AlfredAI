'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, X, Loader2, HelpCircle } from 'lucide-react';
import { cn }               from '@/lib/utils';
import { useSessionStore }  from '@/stores/session.store';
import type { QuizResult }  from '@/stores/session.store';

// ─── API response shape ───────────────────────────────────────────────────────

interface QuizData {
  question:     string;
  options:      string[];   // exactly 4
  correctIndex: number;     // 0–3
  explanation:  string;
  difficulty:   1 | 2 | 3;
}

// ─── Props ────────────────────────────────────────────────────────────────────

export interface QuizCardProps {
  /** The concept to quiz the user on */
  concept:  string;
  /** Extra context to give the quiz endpoint (e.g. the answer text) */
  context?: string;
  /** Callback when the card is dismissed (after answer or manually) */
  onClose:  () => void;
}

// ─── Option button ────────────────────────────────────────────────────────────

interface OptionBtnProps {
  text:       string;
  index:      number;
  selected:   boolean;
  isCorrect:  boolean;
  revealed:   boolean;
  onSelect:   (i: number) => void;
}

function OptionButton({ text, index, selected, isCorrect, revealed, onSelect }: OptionBtnProps) {
  const letter = ['A', 'B', 'C', 'D'][index];

  const variant: 'idle' | 'correct' | 'wrong' | 'highlight' =
    !revealed ? 'idle'
    : selected && isCorrect  ? 'correct'
    : selected && !isCorrect ? 'wrong'
    : isCorrect && revealed  ? 'highlight'
    : 'idle';

  const classes: Record<typeof variant, string> = {
    idle:      'border-border hover:border-purple-500/40 hover:bg-purple-500/5',
    correct:   'border-teal-500/60  bg-teal-500/15  text-teal-200',
    wrong:     'border-red-500/60   bg-red-500/15   text-red-200',
    highlight: 'border-teal-500/40  bg-teal-500/8   text-teal-300',
  };

  const icon =
    variant === 'correct'   ? <CheckCircle2 className="h-4 w-4 text-teal-400 shrink-0" /> :
    variant === 'wrong'     ? <XCircle      className="h-4 w-4 text-red-400  shrink-0" /> :
    variant === 'highlight' ? <CheckCircle2 className="h-4 w-4 text-teal-500/60 shrink-0" /> :
    <span className="h-4 w-4 shrink-0 rounded-sm border border-border/60
                     flex items-center justify-center text-[10px] font-bold
                     text-muted-foreground/50">
      {letter}
    </span>;

  return (
    <motion.button
      type="button"
      disabled={revealed}
      whileHover={!revealed ? { scale: 1.012 } : {}}
      whileTap={!revealed  ? { scale: 0.98  } : {}}
      onClick={() => onSelect(index)}
      className={cn(
        'flex items-center gap-3 w-full rounded-xl border px-4 py-3',
        'text-sm text-left transition-colors duration-200',
        'disabled:cursor-not-allowed outline-none',
        'focus-visible:ring-2 focus-visible:ring-ring',
        classes[variant],
      )}
    >
      {icon}
      <span className="leading-snug">{text}</span>
    </motion.button>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

/**
 * QuizCard — slides up from the bottom of the center panel when triggered.
 *
 * Lifecycle:
 *  1. Mounts → immediately fetches /api/quiz for the given `concept`.
 *  2. Shows a loading skeleton while fetching.
 *  3. Renders 4 options once data arrives.
 *  4. On selection: reveals correct/wrong state, fires confetti, updates store.
 *  5. Auto-closes after 3.5 s, or immediately if user taps ✕.
 */
export default function QuizCard({ concept, context = '', onClose }: QuizCardProps) {
  const [quizData, setQuizData]           = useState<QuizData | null>(null);
  const [loading,  setLoading]            = useState(true);
  const [error,    setError]              = useState<string | null>(null);
  const [selected, setSelected]           = useState<number | null>(null);
  const [revealed, setRevealed]           = useState(false);
  const [closing,  setClosing]            = useState(false);

  const recordResult = useSessionStore((s) => s.recordQuizResult);

  // ── Fetch quiz from API ────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res  = await fetch('/api/quiz', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ concept, context }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as QuizData;
        if (!cancelled) setQuizData(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load quiz');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [concept, context]);

  // ── Trigger close (animated) ───────────────────────────────────────────────
  const dismiss = useCallback(() => {
    setClosing(true);
    setTimeout(onClose, 380);
  }, [onClose]);

  // ── Handle answer selection ────────────────────────────────────────────────
  const handleSelect = useCallback(
    async (index: number) => {
      if (revealed || !quizData) return;

      setSelected(index);
      setRevealed(true);

      const isCorrect = index === quizData.correctIndex;

      // Persist to session store
      const result: QuizResult = {
        id:            `quiz-${Date.now()}`,
        concept,
        question:      quizData.question,
        selectedIndex: index,
        correctIndex:  quizData.correctIndex,
        isCorrect,
        timestamp:     new Date().toISOString(),
      };
      recordResult(result);

      // Confetti on correct (dynamic import to keep bundle lean)
      if (isCorrect) {
        try {
          const confetti = (await import('canvas-confetti')).default;
          confetti({
            particleCount: 130,
            spread:        85,
            origin:        { x: 0.5, y: 0.55 },
            colors:        ['#7C00FF', '#00B4B4', '#F59E0B', '#ffffff'],
            gravity:       0.85,
            scalar:        0.92,
          });
        } catch { /* ignore if blocked */ }
      }

      // Auto-dismiss after user has read the result
      setTimeout(dismiss, 3800);
    },
    [revealed, quizData, concept, recordResult, dismiss],
  );

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <AnimatePresence>
      {!closing && (
        <motion.div
          key="quiz-card"
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0,  opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 280, damping: 28, mass: 0.9 }}
          className="absolute bottom-0 left-0 right-0 z-10 px-6 pb-5"
          role="dialog"
          aria-label={`Quiz about ${concept}`}
          aria-modal="false"
        >
          <div className="mx-auto max-w-2xl rounded-2xl border border-purple-500/20
                          bg-navy-900/95 backdrop-blur-xl shadow-card overflow-hidden">

            {/* ── Header ──────────────────────────────────────────────────── */}
            <div className="flex items-center justify-between px-5 py-3.5
                            border-b border-border bg-purple-500/[0.04]">
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg
                                bg-purple-500/15 text-purple-400 shrink-0">
                  <HelpCircle className="h-3.5 w-3.5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground leading-none">
                    Quick check
                  </p>
                  <p className="text-[10px] text-muted-foreground/60 mt-0.5 capitalize">
                    {concept}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={dismiss}
                aria-label="Close quiz"
                className="flex h-7 w-7 items-center justify-center rounded-lg
                           text-muted-foreground/50 hover:text-foreground
                           hover:bg-white/5 transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* ── Body ────────────────────────────────────────────────────── */}
            <div className="px-5 py-4 space-y-3">

              {/* Loading */}
              {loading && (
                <div className="flex items-center gap-3 py-6 justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-purple-400" />
                  <span className="text-sm text-muted-foreground">
                    Generating quiz…
                  </span>
                </div>
              )}

              {/* Error */}
              {error && !loading && (
                <div className="text-sm text-red-400 py-3 text-center">
                  {error} — <button onClick={dismiss} className="underline">dismiss</button>
                </div>
              )}

              {/* Quiz */}
              {quizData && !loading && (
                <>
                  {/* Question */}
                  <p className="text-sm font-medium text-foreground leading-relaxed">
                    {quizData.question}
                  </p>

                  {/* Options grid */}
                  <div className="grid grid-cols-1 gap-2">
                    {quizData.options.map((opt, i) => (
                      <OptionButton
                        key={i}
                        text={opt}
                        index={i}
                        selected={selected === i}
                        isCorrect={i === quizData.correctIndex}
                        revealed={revealed}
                        onSelect={handleSelect}
                      />
                    ))}
                  </div>

                  {/* Explanation (shown after answering) */}
                  <AnimatePresence>
                    {revealed && quizData.explanation && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.35, ease: 'easeOut' }}
                        className="overflow-hidden"
                      >
                        <div className={cn(
                          'flex gap-2.5 rounded-xl px-4 py-3 text-xs leading-relaxed',
                          selected === quizData.correctIndex
                            ? 'border border-teal-500/20 bg-teal-500/6 text-teal-200'
                            : 'border border-amber-500/20 bg-amber-500/6 text-amber-200',
                        )}>
                          <span className="text-base leading-none shrink-0 mt-0.5">
                            {selected === quizData.correctIndex ? '🎉' : '💡'}
                          </span>
                          <p>{quizData.explanation}</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              )}
            </div>

            {/* ── Footer ──────────────────────────────────────────────────── */}
            {revealed && (
              <div className="flex items-center justify-end px-5 py-3
                              border-t border-border">
                <span className="text-xs text-muted-foreground/50 mr-auto">
                  Closing in a moment…
                </span>
                <button
                  type="button"
                  onClick={dismiss}
                  className="text-xs text-muted-foreground/60 hover:text-foreground
                             underline underline-offset-2 transition-colors"
                >
                  Dismiss now
                </button>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
