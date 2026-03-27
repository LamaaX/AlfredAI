'use client';

import React, {
  useState, useRef, useEffect, useCallback, KeyboardEvent,
} from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Mic, MicOff, X, ArrowUp, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Web Speech API types ─────────────────────────────────────────────────────
// The spec types aren't in lib.dom.d.ts by default; augment them minimally.

interface SpeechRecognitionEvent extends Event {
  results:   SpeechRecognitionResultList;
  resultIndex: number;
}
interface SpeechRecognitionResultList {
  [index: number]: SpeechRecognitionResult;
  length: number;
}
interface SpeechRecognitionResult {
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}
interface SpeechRecognitionAlternative {
  transcript: string;
}
interface SpeechRecognitionInstance extends EventTarget {
  continuous:    boolean;
  interimResults: boolean;
  lang:           string;
  onresult:       ((e: SpeechRecognitionEvent) => void) | null;
  onerror:        ((e: Event) => void) | null;
  onend:          (() => void) | null;
  start(): void;
  stop():  void;
}

declare global {
  interface Window {
    SpeechRecognition?:       new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

// ─── Props ────────────────────────────────────────────────────────────────────

export interface QueryInputProps {
  /** Called when the user submits a query */
  onSubmit: (query: string) => void;
  /** True while a stream is active — disables input */
  isLoading: boolean;
  /** Mirror of the stream's isStreaming state (used for animation trigger) */
  isStreaming: boolean;
  /** Current depth level (1–5) */
  depth?: number;
  onDepthChange?: (d: number) => void;
  /** BCP-47 language code for STT, e.g. 'en-IN', 'hi-IN'. Default: 'en-IN' */
  sttLanguage?: string;
}

// ─── Sarvam language options ───────────────────────────────────────────────────────────────

const SARVAM_LANGUAGES: { code: string; label: string }[] = [
  { code: 'en-IN', label: 'English (India)' },
  { code: 'hi-IN', label: 'Hindi' },
  { code: 'bn-IN', label: 'Bengali' },
  { code: 'ta-IN', label: 'Tamil' },
  { code: 'te-IN', label: 'Telugu' },
  { code: 'kn-IN', label: 'Kannada' },
  { code: 'ml-IN', label: 'Malayalam' },
  { code: 'mr-IN', label: 'Marathi' },
  { code: 'gu-IN', label: 'Gujarati' },
  { code: 'od-IN', label: 'Odia' },
  { code: 'pa-IN', label: 'Punjabi' },
];

// ─── Thinking dots (reused for the inline loading state) ─────────────────────

function ThinkingBar() {
  return (
    <div className="flex items-center gap-1.5 px-1" aria-hidden>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-purple-400"
          animate={{ scale: [1, 1.6, 1], opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 0.85, repeat: Infinity, delay: i * 0.17, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}

// ─── Depth selector ───────────────────────────────────────────────────────────

const DEPTH_LABELS = ['', '1 · Surface', '2 · Beginner', '3 · Moderate', '4 · Deep', '5 · Expert'];

function DepthSelector({
  depth,
  onChange,
  disabled,
}: {
  depth: number;
  onChange: (d: number) => void;
  disabled: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-2xs text-muted-foreground/60 uppercase tracking-wider shrink-0">
        Depth
      </span>
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => !disabled && onChange(d)}
            disabled={disabled}
            aria-label={`Set depth ${DEPTH_LABELS[d]}`}
            aria-pressed={depth === d}
            className={cn(
              'h-2 w-4 rounded-full transition-all duration-200',
              depth >= d
                ? 'bg-purple-500'
                : 'bg-border hover:bg-muted-foreground/30',
              disabled && 'cursor-not-allowed opacity-50',
            )}
          />
        ))}
      </div>
      <span className="text-2xs text-muted-foreground/50">{DEPTH_LABELS[depth]}</span>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

/**
 * QueryInput — the primary input interface for the /learn page.
 *
 * Animations:
 *  - Submitted: input bar slides up (layoutId coordination) and shrinks
 *  - Idle: full-size, centered appearance
 *
 * Keyboard:
 *  - Enter: submit
 *  - Escape: clear / cancel
 *
 * Voice:
 *  - Mic button toggles Web Speech API continuous recognition
 *  - Mic turns red + pulses when recording
 *  - Interim results fill the input in real time
 */
export default function QueryInput({
  onSubmit,
  isLoading,
  isStreaming,
  depth = 2,
  onDepthChange,
  sttLanguage = 'en-IN',
}: QueryInputProps) {
  const [value,      setValue]      = useState('');
  const [micActive,  setMicActive]  = useState(false);
  const [micError,   setMicError]   = useState<string | null>(null);
  const [micLoading, setMicLoading] = useState(false);  // true while sending to Sarvam
  const [recSecs,    setRecSecs]    = useState(0);       // recording duration counter

  const inputRef       = useRef<HTMLInputElement>(null);
  const mediaRecRef    = useRef<MediaRecorder | null>(null);
  const chunksRef      = useRef<Blob[]>([]);
  const timerRef       = useRef<ReturnType<typeof setInterval> | null>(null);
  const speechRef      = useRef<any | null>(null);
  const hasSubmitted   = isStreaming || isLoading;

  // ── Focus on mount ──────────────────────────────────────────────────────────
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // ── Re-focus after stream completes ────────────────────────────────────────
  useEffect(() => {
    if (!isStreaming && !isLoading) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isStreaming, isLoading]);

  // ── Cleanup speech on unmount ───────────────────────────────────────────────
  useEffect(() => {
    return () => { speechRef.current?.stop(); };
  }, []);

  // ── Submit handler ──────────────────────────────────────────────────────────
  const handleSubmit = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;

    // Stop voice if active
    if (micActive) {
      speechRef.current?.stop();
      setMicActive(false);
    }

    onSubmit(trimmed);
    setValue('');
  }, [value, isLoading, micActive, onSubmit]);

  // ── Keyboard shortcuts ──────────────────────────────────────────────────────
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setValue('');
        speechRef.current?.stop();
        setMicActive(false);
        inputRef.current?.blur();
      }
    },
    [handleSubmit],
  );

  // ── Web Speech API ──────────────────────────────────────────────────────────
  const toggleMic = useCallback(() => {
    if (isLoading) return;

    const SpeechRecognition =
      window.SpeechRecognition ?? window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setMicError('Voice input is not supported in this browser.');
      setTimeout(() => setMicError(null), 3500);
      return;
    }

    if (micActive) {
      speechRef.current?.stop();
      setMicActive(false);
      return;
    }

    const recognition          = new SpeechRecognition();
    recognition.continuous     = true;
    recognition.interimResults = true;
    recognition.lang           = 'en-US';
    speechRef.current          = recognition;

    recognition.onresult = (e) => {
      let interim  = '';
      let finalStr = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalStr += t;
        else interim += t;
      }
      setValue((prev) => (finalStr ? prev + finalStr : prev.replace(/\s*$/, '') + ' ' + interim).trimStart());
    };

    recognition.onerror = () => {
      setMicActive(false);
      setMicError('Microphone access denied or error.');
      setTimeout(() => setMicError(null), 3000);
    };

    recognition.onend = () => setMicActive(false);

    recognition.start();
    setMicActive(true);
  }, [isLoading, micActive]);

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <motion.div
      layout
      className="shrink-0 border-b border-border bg-navy-900/60 backdrop-blur-sm"
      animate={{ paddingTop: hasSubmitted ? 12 : 20, paddingBottom: hasSubmitted ? 12 : 20 }}
      transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      <div className="px-8">
        {/* ── Main input row ──────────────────────────────────────────────────── */}
        <motion.div
          layout
          className={cn(
            'relative mx-auto flex items-center gap-2 rounded-2xl border bg-navy-800/80',
            'transition-colors duration-200',
            isLoading
              ? 'border-purple-500/40 shadow-glow-sm'
              : 'border-border hover:border-purple-500/25 focus-within:border-purple-500/50 focus-within:shadow-glow-sm',
          )}
          animate={{ maxWidth: hasSubmitted ? 620 : 720 }}
          transition={{ duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] }}
        >
          {/* Search icon / loading spinner */}
          <div className="pointer-events-none pl-4 shrink-0 text-muted-foreground/40">
            <AnimatePresence mode="wait" initial={false}>
              {isLoading ? (
                <motion.div
                  key="loader"
                  initial={{ opacity: 0, rotate: -90 }}
                  animate={{ opacity: 1, rotate: 0   }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Loader2 className="h-5 w-5 text-purple-400 animate-spin" />
                </motion.div>
              ) : (
                <motion.div
                  key="search"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  <Search className="h-5 w-5" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Text input */}
          <input
            ref={inputRef}
            id="learn-query-input"
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            placeholder={
              micActive
                ? 'Listening… speak now'
                : hasSubmitted
                  ? 'Ask a follow-up…'
                  : 'What would you like to understand deeply?'
            }
            aria-label="Learning query"
            className={cn(
              'flex-1 min-w-0 bg-transparent py-3.5 text-base text-foreground',
              'placeholder:text-muted-foreground/35 outline-none',
              'transition-all duration-200',
              isLoading && 'cursor-not-allowed opacity-60',
              hasSubmitted && 'text-sm py-3',
            )}
          />

          {/* Loading pulse / thinking indicator inside input */}
          <AnimatePresence>
            {isLoading && value === '' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <ThinkingBar />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Clear button */}
          <AnimatePresence>
            {value && !isLoading && (
              <motion.button
                type="button"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0,   opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={() => { setValue(''); inputRef.current?.focus(); }}
                aria-label="Clear query"
                className="p-1 rounded-full text-muted-foreground/50 hover:text-foreground
                           hover:bg-white/5 transition-colors duration-150 shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </motion.button>
            )}
          </AnimatePresence>

          {/* Mic button */}
          <button
            type="button"
            onClick={toggleMic}
            disabled={isLoading || micLoading}
            aria-label={micActive ? 'Stop recording' : 'Start voice input (Sarvam STT)'}
            aria-pressed={micActive}
            title={micActive ? `Stop — ${recSecs}s` : 'Record voice (Sarvam AI)'}
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl mr-1',
              'transition-all duration-200 outline-none',
              'focus-visible:ring-2 focus-visible:ring-ring',
              micActive
                ? 'bg-red-500/20 text-red-400 animate-glow-pulse'
                : micLoading
                  ? 'bg-purple-500/15 text-purple-400'
                  : 'text-muted-foreground/50 hover:bg-white/5 hover:text-foreground',
              (isLoading || micLoading) && 'cursor-not-allowed opacity-40',
            )}
          >
            {micLoading
              ? <Loader2 className="h-4 w-4 animate-spin" />
              : micActive
                ? <MicOff className="h-4 w-4 animate-pulse" />
                : <Mic    className="h-4 w-4" />
            }
          </button>

          {/* Submit button */}
          <motion.button
            type="button"
            onClick={handleSubmit}
            disabled={!value.trim() || isLoading}
            whileHover={value.trim() && !isLoading ? { scale: 1.05 } : {}}
            whileTap={value.trim() && !isLoading ? { scale: 0.92 } : {}}
            aria-label="Submit query"
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl mr-2',
              'transition-all duration-200 outline-none',
              'focus-visible:ring-2 focus-visible:ring-ring',
              value.trim() && !isLoading
                ? 'bg-purple-500 text-white shadow-glow-sm hover:bg-purple-400'
                : 'bg-border/50 text-muted-foreground/30 cursor-not-allowed',
            )}
          >
            <ArrowUp className="h-4 w-4" />
          </motion.button>
        </motion.div>

        {/* ── Hint strip / meta row ───────────────────────────────────────────── */}
        <motion.div
          layout
          className="mt-2.5 flex items-center justify-between px-1"
          animate={{ opacity: hasSubmitted ? 0.7 : 1 }}
          transition={{ duration: 0.3 }}
        >
          {/* Depth selector */}
          <DepthSelector
            depth={depth}
            onChange={onDepthChange ?? (() => {})}
            disabled={isLoading}
          />

          {/* Keyboard hints + recording status */}
          <div className="flex items-center gap-3 text-2xs text-muted-foreground/40">
            {micError ? (
              <span className="text-red-400">{micError}</span>
            ) : micActive ? (
              <span className="flex items-center gap-1.5 text-red-400 font-medium">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
                </span>
                Recording {recSecs}s · tap to stop
              </span>
            ) : micLoading ? (
              <span className="text-purple-400 font-medium">Transcribing with Sarvam AI…</span>
            ) : (
              <>
                <span>
                  <kbd className="rounded border border-border px-1 py-0.5 font-mono text-[9px]">↵</kbd>
                  {' '}Submit
                </span>
                <span>
                  <kbd className="rounded border border-border px-1 py-0.5 font-mono text-[9px]">Esc</kbd>
                  {' '}Clear
                </span>
                <span className="ml-auto text-muted-foreground/25">
                  🎙 Sarvam AI
                </span>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
