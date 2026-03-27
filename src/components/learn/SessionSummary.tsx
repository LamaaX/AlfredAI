'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence }   from 'framer-motion';
import {
  X, Download, Sparkles, BookOpen,
  Brain, CheckCircle2, XCircle, Trophy,
  Clock, Loader2,
} from 'lucide-react';
import { cn }                        from '@/lib/utils';
import { useSessionStore }           from '@/stores/session.store';
import ComprehensionScore            from '@/components/learn/ComprehensionScore';
import { format, formatDuration, intervalToDuration } from 'date-fns';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function sessionDuration(startIso: string | null): string {
  if (!startIso) return '—';
  const duration = intervalToDuration({
    start: new Date(startIso),
    end:   new Date(),
  });
  return formatDuration(duration, { format: ['hours', 'minutes', 'seconds'] }) || 'just now';
}

// ─── Props ────────────────────────────────────────────────────────────────────

export interface SessionSummaryProps {
  onClose: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * SessionSummary — full-screen backdrop modal triggered by "End Session".
 *
 * Shows:
 *  - Comprehension score ring (animated)
 *  - Concepts explored list
 *  - Quiz results (correct / total)
 *  - AI-generated "next topics" from /api/suggest
 *  - Download PDF button (jsPDF)
 */
export default function SessionSummary({ onClose }: SessionSummaryProps) {
  const {
    comprehensionScore,
    quizResults,
    sessionStartTime,
    conceptsExplored,
    resetSession,
  } = useSessionStore();

  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const correctCount = quizResults.filter((r) => r.isCorrect).length;
  const totalQuizzes = quizResults.length;

  // ── Fetch next-topic suggestions on mount ─────────────────────────────────
  useEffect(() => {
    if (conceptsExplored.length === 0) {
      setLoadingSuggestions(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res  = await fetch('/api/suggest', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ concepts: conceptsExplored, count: 3 }),
        });
        const data = (await res.json()) as { suggestions: string[] };
        if (!cancelled) setSuggestions(data.suggestions ?? []);
      } catch { /* ignore */ }
      if (!cancelled) setLoadingSuggestions(false);
    })();
    return () => { cancelled = true; };
  }, [conceptsExplored]);

  // ── PDF download ─────────────────────────────────────────────────────────
  const handleDownload = useCallback(async () => {
    setDownloading(true);
    try {
      const { jsPDF } = await import('jspdf');
      const doc       = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW     = doc.internal.pageSize.getWidth();
      const margin    = 18;
      const col       = pageW - margin * 2;
      let   y         = margin;

      // ── Title ────────────────────────────────────────────────────────────
      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.text('RUE+ Session Summary', margin, y);
      y += 9;

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(120);
      doc.text(
        `Generated on ${format(new Date(), 'PPpp')}  ·  Duration: ${sessionDuration(sessionStartTime)}`,
        margin, y,
      );
      y += 10;

      // ── Divider ──────────────────────────────────────────────────────────
      doc.setDrawColor(200);
      doc.line(margin, y, pageW - margin, y);
      y += 8;

      // ── Score ────────────────────────────────────────────────────────────
      doc.setTextColor(0);
      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.text('Comprehension Score', margin, y);
      y += 7;
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.text(`${comprehensionScore} / 100`, margin + 4, y);
      y += 10;

      // ── Quiz results ─────────────────────────────────────────────────────
      if (totalQuizzes > 0) {
        doc.setFontSize(13);
        doc.setFont('helvetica', 'bold');
        doc.text('Quiz Performance', margin, y);
        y += 7;
        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');
        doc.text(`${correctCount} correct of ${totalQuizzes} attempt${totalQuizzes !== 1 ? 's' : ''}`, margin + 4, y);
        y += 10;
      }

      // ── Concepts ─────────────────────────────────────────────────────────
      if (conceptsExplored.length > 0) {
        doc.setFontSize(13);
        doc.setFont('helvetica', 'bold');
        doc.text('Concepts Explored', margin, y);
        y += 7;
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        conceptsExplored.forEach((c, i) => {
          doc.text(`${i + 1}. ${c}`, margin + 4, y);
          y += 6;
          if (y > 270) { doc.addPage(); y = margin; }
        });
        y += 4;
      }

      // ── Next topics ───────────────────────────────────────────────────────
      if (suggestions.length > 0) {
        doc.setFontSize(13);
        doc.setFont('helvetica', 'bold');
        doc.text('Suggested Next Topics', margin, y);
        y += 7;
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        suggestions.forEach((s, i) => {
          doc.text(`${i + 1}. ${s}`, margin + 4, y);
          y += 6;
        });
      }

      doc.save(`rue-session-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    } catch (err) {
      console.error('[SessionSummary] PDF error:', err);
    } finally {
      setDownloading(false);
    }
  }, [comprehensionScore, conceptsExplored, quizResults, suggestions, sessionStartTime, totalQuizzes, correctCount]);

  // ── End & reset session ──────────────────────────────────────────────────
  const handleEndSession = useCallback(() => {
    resetSession();
    onClose();
  }, [resetSession, onClose]);

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <AnimatePresence>
      <motion.div
        key="session-summary-backdrop"
        className="fixed inset-0 z-modal flex items-center justify-center p-4"
        style={{ backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      >
        {/* Background overlay */}
        <div className="absolute inset-0 bg-background/80" aria-hidden />

        {/* Card */}
        <motion.div
          key="session-summary-card"
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1,   opacity: 1, y: 0  }}
          exit={{ scale: 0.92,   opacity: 0         }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto
                     rounded-3xl border border-white/[0.08] bg-navy-900/95
                     backdrop-blur-xl shadow-card"
          role="dialog"
          aria-modal="true"
          aria-label="Session summary"
        >
          {/* ── Header ─────────────────────────────────────────────────────── */}
          <div className="flex items-start justify-between px-7 pt-7 pb-5">
            <div>
              <div className="flex items-center gap-2.5 mb-1">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl
                                bg-gradient-to-br from-purple-500 to-teal-500 shrink-0">
                  <Trophy className="h-4 w-4 text-white" />
                </div>
                <h2 className="font-display text-xl font-bold text-foreground">
                  Session Complete!
                </h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Duration: {sessionDuration(sessionStartTime)}
                {sessionStartTime && (
                  <span className="text-muted-foreground/50 ml-2">
                    · Started {format(new Date(sessionStartTime), 'p')}
                  </span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close session summary"
              className="flex h-8 w-8 items-center justify-center rounded-xl
                         text-muted-foreground/60 hover:text-foreground
                         hover:bg-white/5 transition-colors shrink-0 mt-0.5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* ── Score row ──────────────────────────────────────────────────── */}
          <div className="grid grid-cols-3 gap-4 px-7 pb-6">
            {/* Comprehension ring */}
            <div className="flex flex-col items-center gap-2 rounded-2xl border
                            border-border bg-white/[0.02] p-4">
              <ComprehensionScore score={comprehensionScore} size="md" showLabel={false} />
              <span className="text-xs text-muted-foreground/60 text-center">
                Comprehension
              </span>
            </div>

            {/* Concepts count */}
            <div className="flex flex-col items-center justify-center gap-1.5 rounded-2xl
                            border border-border bg-white/[0.02] p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl
                              bg-purple-500/15 text-purple-400">
                <BookOpen className="h-5 w-5" />
              </div>
              <span className="text-2xl font-bold font-mono text-foreground">
                {conceptsExplored.length}
              </span>
              <span className="text-xs text-muted-foreground/60">Concepts</span>
            </div>

            {/* Quiz score */}
            <div className="flex flex-col items-center justify-center gap-1.5 rounded-2xl
                            border border-border bg-white/[0.02] p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl
                              bg-teal-500/15 text-teal-400">
                <Brain className="h-5 w-5" />
              </div>
              <span className="text-2xl font-bold font-mono text-foreground">
                {totalQuizzes > 0 ? `${correctCount}/${totalQuizzes}` : '—'}
              </span>
              <span className="text-xs text-muted-foreground/60">Quiz Score</span>
            </div>
          </div>

          <div className="h-px bg-border mx-7" />

          {/* ── Concepts list ──────────────────────────────────────────────── */}
          {conceptsExplored.length > 0 && (
            <div className="px-7 py-5">
              <p className="text-xs font-semibold uppercase tracking-widest
                            text-muted-foreground/60 mb-3">
                Concepts Explored
              </p>
              <div className="flex flex-wrap gap-2">
                {conceptsExplored.map((c, i) => (
                  <motion.span
                    key={c}
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1,    opacity: 1 }}
                    transition={{ delay: i * 0.04 }}
                    className="rounded-full border border-purple-500/30
                               bg-purple-500/8 px-3 py-1 text-xs
                               text-purple-300 font-medium"
                  >
                    {c}
                  </motion.span>
                ))}
              </div>
            </div>
          )}

          {/* ── Quiz results detail ────────────────────────────────────────── */}
          {quizResults.length > 0 && (
            <>
              <div className="h-px bg-border mx-7" />
              <div className="px-7 py-5">
                <p className="text-xs font-semibold uppercase tracking-widest
                              text-muted-foreground/60 mb-3">
                  Quiz Results
                </p>
                <div className="space-y-2">
                  {quizResults.map((r) => (
                    <div
                      key={r.id}
                      className={cn(
                        'flex items-start gap-3 rounded-xl border px-4 py-2.5',
                        r.isCorrect
                          ? 'border-teal-500/20 bg-teal-500/5'
                          : 'border-red-500/20 bg-red-500/5',
                      )}
                    >
                      {r.isCorrect
                        ? <CheckCircle2 className="h-4 w-4 text-teal-400 mt-0.5 shrink-0" />
                        : <XCircle      className="h-4 w-4 text-red-400  mt-0.5 shrink-0" />
                      }
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-foreground/80 truncate">
                          {r.question}
                        </p>
                        <p className="text-[10px] text-muted-foreground/50 mt-0.5 capitalize">
                          {r.concept}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ── Next topics ────────────────────────────────────────────────── */}
          <div className="h-px bg-border mx-7" />
          <div className="px-7 py-5">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="h-3.5 w-3.5 text-purple-400" />
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/60">
                Explore Next
              </p>
            </div>
            {loadingSuggestions ? (
              <div className="flex items-center gap-2 py-2">
                <Loader2 className="h-4 w-4 animate-spin text-purple-400" />
                <span className="text-sm text-muted-foreground/60">Generating suggestions…</span>
              </div>
            ) : suggestions.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {suggestions.map((s, i) => (
                  <motion.div
                    key={s}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + i * 0.08 }}
                    className="rounded-xl border border-teal-500/20 bg-teal-500/5
                               px-3 py-2.5 text-center"
                  >
                    <span className="text-xs text-teal-300 font-medium leading-snug">
                      {s}
                    </span>
                  </motion.div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground/50">
                Add your API key to enable suggestions.
              </p>
            )}
          </div>

          {/* ── Footer actions ─────────────────────────────────────────────── */}
          <div className="flex items-center gap-3 px-7 pt-2 pb-7">
            {/* Download PDF */}
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="flex items-center gap-2 rounded-xl border border-border
                         bg-white/[0.03] px-4 py-2.5 text-sm font-medium
                         text-muted-foreground hover:border-purple-500/30
                         hover:text-foreground transition-all duration-200
                         disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {downloading
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : <Download className="h-4 w-4" />
              }
              {downloading ? 'Generating…' : 'Download PDF'}
            </button>

            <div className="flex-1" />

            {/* Continue learning */}
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-2 rounded-xl border border-border
                         px-4 py-2.5 text-sm font-medium text-muted-foreground
                         hover:text-foreground hover:bg-white/5
                         transition-all duration-200"
            >
              Continue
            </button>

            {/* End & reset */}
            <button
              type="button"
              onClick={handleEndSession}
              className="flex items-center gap-2 rounded-xl
                         bg-gradient-to-r from-purple-500 to-teal-500
                         px-4 py-2.5 text-sm font-semibold text-white
                         hover:opacity-90 transition-opacity duration-200"
            >
              <Clock className="h-4 w-4" />
              End Session
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
