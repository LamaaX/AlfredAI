'use client';

import { useState, useEffect, useRef } from 'react';

interface UseCountUpOptions {
  /** Target number to count to */
  end: number;
  /** Duration of animation in ms */
  duration?: number;
  /** Delay before starting in ms (after element enters view) */
  delay?: number;
  /** Whether the trigger element is in view */
  inView: boolean;
}

/**
 * useCountUp — animates a number from 0 → end when `inView` becomes true.
 * Uses requestAnimationFrame for smooth 60fps counting.
 */
export function useCountUp({
  end,
  duration = 1800,
  delay = 0,
  inView,
}: UseCountUpOptions): number {
  const [count, setCount] = useState(0);
  const rafRef     = useRef<number>(0);
  const startRef   = useRef<number | null>(null);
  const hasRunRef  = useRef(false);

  useEffect(() => {
    if (!inView || hasRunRef.current) return;
    hasRunRef.current = true;

    const delayTimeout = setTimeout(() => {
      const step = (timestamp: number) => {
        if (startRef.current === null) startRef.current = timestamp;
        const elapsed  = timestamp - startRef.current;
        const progress = Math.min(elapsed / duration, 1);
        // Ease-out cubic
        const eased    = 1 - Math.pow(1 - progress, 3);
        setCount(Math.floor(eased * end));

        if (progress < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          setCount(end);
        }
      };
      rafRef.current = requestAnimationFrame(step);
    }, delay);

    return () => {
      clearTimeout(delayTimeout);
      cancelAnimationFrame(rafRef.current);
    };
  }, [inView, end, duration, delay]);

  return count;
}
