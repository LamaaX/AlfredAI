'use client';

import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function scoreColor(score: number): string {
  if (score < 40) return '#EF4444'; // red-500
  if (score < 70) return '#F59E0B'; // amber-400
  return '#14B8A6';                 // teal-500
}

function scoreLabel(score: number): string {
  if (score < 20) return 'Novice';
  if (score < 40) return 'Learning';
  if (score < 60) return 'Developing';
  if (score < 80) return 'Proficient';
  return 'Expert';
}

// ─── Props ────────────────────────────────────────────────────────────────────

export type ScoreSize = 'sm' | 'md' | 'lg';

export interface ComprehensionScoreProps {
  score:       number;         // 0–100
  size?:       ScoreSize;
  showLabel?:  boolean;
  showStatus?: boolean;        // shows e.g. "Developing"
  className?:  string;
}

// ─── Size config ──────────────────────────────────────────────────────────────

const SIZE_CONFIG = {
  sm: { dim: 60,  strokeW: 3.5, textClass: 'text-[11px]' },
  md: { dim: 88,  strokeW: 4.5, textClass: 'text-sm'     },
  lg: { dim: 120, strokeW: 5.5, textClass: 'text-xl'     },
} satisfies Record<ScoreSize, { dim: number; strokeW: number; textClass: string }>;

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * ComprehensionScore — animated SVG ring showing 0–100 mastery score.
 *
 * Colour transitions: red (0–40) → amber (40–70) → teal (70–100).
 * The stroke-dashoffset and the counter number both animate smoothly when
 * `score` changes using a requestAnimationFrame easing loop.
 */
export default function ComprehensionScore({
  score,
  size      = 'md',
  showLabel  = true,
  showStatus = false,
  className,
}: ComprehensionScoreProps) {
  const { dim, strokeW, textClass } = SIZE_CONFIG[size];

  // Animated "displayed" score (for the number inside the ring)
  const [displayed, setDisplayed] = useState(score);
  const rafRef                    = useRef<number | null>(null);
  const prevScore                 = useRef(score);

  useEffect(() => {
    const from = prevScore.current;
    const to   = score;
    if (from === to) return;

    const startTs = performance.now();
    const duration = 700;

    const tick = (now: number) => {
      const t = Math.min((now - startTs) / duration, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayed(Math.round(from + (to - from) * eased));
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        prevScore.current = to;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [score]);

  // SVG ring math
  const cx     = dim / 2;
  const cy     = dim / 2;
  const r      = (dim / 2) - strokeW - 2;
  const circ   = 2 * Math.PI * r;
  const offset = circ * (1 - score / 100);
  const color  = scoreColor(score);

  return (
    <div
      className={cn('flex flex-col items-center gap-1 select-none', className)}
      aria-label={`Comprehension score: ${score}%`}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={score}
    >
      {/* Ring */}
      <div className="relative" style={{ width: dim, height: dim }}>
        <svg
          className="absolute inset-0 -rotate-90"
          width={dim}
          height={dim}
          viewBox={`0 0 ${dim} ${dim}`}
          aria-hidden
        >
          {/* Track */}
          <circle
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke="hsl(var(--border))"
            strokeWidth={strokeW}
          />
          {/* Progress arc */}
          <circle
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke={color}
            strokeWidth={strokeW}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            style={{
              transition:
                'stroke-dashoffset 0.7s cubic-bezier(0.4,0,0.2,1),' +
                'stroke 0.5s ease',
            }}
          />
        </svg>

        {/* Centre value */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5">
          <span
            className={cn('font-mono font-bold tabular-nums leading-none', textClass)}
            style={{ color }}
          >
            {displayed}%
          </span>
          {size === 'lg' && (
            <span className="text-[10px] text-muted-foreground/60 uppercase tracking-wider">
              Mastery
            </span>
          )}
        </div>
      </div>

      {/* Label below ring */}
      {showLabel && size !== 'sm' && (
        <span className="text-[10px] text-muted-foreground/60 uppercase tracking-wider font-semibold">
          {showStatus ? scoreLabel(score) : 'Mastery'}
        </span>
      )}
    </div>
  );
}
