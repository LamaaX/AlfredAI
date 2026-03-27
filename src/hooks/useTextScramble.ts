'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import gsap from 'gsap';

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&';

function randomChar(): string {
  return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
}

interface UseTextScrambleOptions {
  /** Final resolved text */
  text: string;
  /** Total duration of the scramble-to-resolve effect in ms */
  duration?: number;
  /** Delay before starting in ms */
  delay?: number;
  /** Whether to auto-start on mount */
  autoStart?: boolean;
}

interface UseTextScrambleReturn {
  /** The currently displayed (possibly scrambled) text */
  displayText: string;
  /** Returns true once the text has fully resolved */
  isComplete: boolean;
  /** Trigger the scramble effect manually */
  start: () => void;
}

/**
 * useTextScramble — GSAP-driven letter scramble effect.
 *
 * Each character is "resolved" one at a time from left-to-right over `duration`.
 * While a character is unresolved it randomly flips through SCRAMBLE_CHARS
 * on every GSAP ticker tick, creating a digital noise effect.
 *
 * SSR-safe: initialises `displayText` to the real text so server and client
 * render the same HTML. The scramble animation only starts after mount.
 */
export function useTextScramble({
  text,
  duration = 1200,
  delay = 0,
  autoStart = true,
}: UseTextScrambleOptions): UseTextScrambleReturn {
  // ⚠️  Initialize with the REAL text so SSR and the first client paint match.
  // Math.random() in the initialiser would produce different values on the
  // server vs the browser, causing the "Text content does not match" hydration
  // error. The scramble kicks in client-side only after mount (see useEffect).
  const [displayText, setDisplayText] = useState<string>(text);
  const [isComplete, setIsComplete] = useState(false);

  // Track which indices are "resolved" (no longer scrambling)
  const resolvedRef = useRef<boolean[]>(new Array(text.length).fill(false));
  const tickerRef   = useRef<gsap.core.Tween | null>(null);
  const timeoutRef  = useRef<ReturnType<typeof setTimeout>>();

  const start = useCallback(() => {
    // Reset
    resolvedRef.current = new Array(text.length).fill(false);
    setIsComplete(false);

    // Immediately show scrambled text when the effect begins (client-only)
    setDisplayText(text.split('').map((c) => (c === ' ' ? ' ' : randomChar())).join(''));

    timeoutRef.current = setTimeout(() => {
      const perChar = duration / text.length;

      // Schedule each character's resolution moment
      text.split('').forEach((_, i) => {
        gsap.delayedCall((perChar * i) / 1000, () => {
          resolvedRef.current[i] = true;
          // If this was the last char, mark complete after a tick
          if (i === text.length - 1) {
            gsap.delayedCall(0.05, () => {
              setDisplayText(text);
              setIsComplete(true);
            });
          }
        });
      });

      // GSAP ticker keeps scrambling unresolved chars at 60fps
      const ticker = gsap.ticker.add(() => {
        const chars = text.split('').map((c, i) => {
          if (c === ' ') return ' ';
          if (resolvedRef.current[i]) return c;
          return randomChar();
        });
        setDisplayText(chars.join(''));
      });

      // Store cleanup reference — stop ticker shortly after last char resolves
      tickerRef.current = gsap.delayedCall((duration + 200) / 1000, () => {
        gsap.ticker.remove(ticker);
      });
    }, delay);
  }, [text, duration, delay]);

  useEffect(() => {
    // Only runs on the client after hydration — safe to call Math.random() here
    if (autoStart) start();
    return () => {
      clearTimeout(timeoutRef.current);
      tickerRef.current?.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart, start]);

  return { displayText, isComplete, start };
}
