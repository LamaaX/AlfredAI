'use client';

import React, { useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { ConceptTag } from '@/lib/mistral';

// ─── Difficulty config ────────────────────────────────────────────────────────

const DIFFICULTY: Record<
  ConceptTag['difficulty'],
  { label: string; classes: string; ring: string; glow: string }
> = {
  1: {
    label:   'Beginner',
    classes: 'border-teal-500/40   bg-teal-500/10   text-teal-300   hover:bg-teal-500/20',
    ring:    'ring-teal-500/30',
    glow:    'rgba(0,180,180,0.35)',
  },
  2: {
    label:   'Intermediate',
    classes: 'border-amber-500/40  bg-amber-500/10  text-amber-300  hover:bg-amber-500/20',
    ring:    'ring-amber-500/30',
    glow:    'rgba(245,158,11,0.35)',
  },
  3: {
    label:   'Advanced',
    classes: 'border-purple-500/40 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20',
    ring:    'ring-purple-500/30',
    glow:    'rgba(124,0,255,0.40)',
  },
};

// ─── Props ────────────────────────────────────────────────────────────────────

export interface ConceptPillProps {
  term:        string;
  difficulty:  ConceptTag['difficulty'];
  reason:      string;
  /** Called after the ripple animation completes */
  onClick:     (term: string) => void;
  /** Stagger index — delays the appear animation */
  index?:      number;
}

// ─── Component ───────────────────────────────────────────────────────────────

/**
 * ConceptPill — a clickable concept tag shown below an AI answer.
 *
 * Features:
 * - Colour-coded by difficulty: teal (1) | amber (2) | purple (3)
 * - Scale 0.8 → 1 entrance animation (staggered by `index`)
 * - Hover: shows a tooltip with the concept's "reason"
 * - Click: radial ripple effect, then invokes `onClick(term)`
 */
export default function ConceptPill({
  term,
  difficulty,
  reason,
  onClick,
  index = 0,
}: ConceptPillProps) {
  const config = DIFFICULTY[difficulty];
  const pillRef               = useRef<HTMLButtonElement>(null);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const nextId = useRef(0);

  // ── Ripple on click ────────────────────────────────────────────────────────
  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const rect = pillRef.current?.getBoundingClientRect();
      if (rect) {
        const id = nextId.current++;
        const x  = e.clientX - rect.left;
        const y  = e.clientY - rect.top;
        setRipples((r) => [...r, { id, x, y }]);
        // Remove ripple after animation
        setTimeout(() => setRipples((r) => r.filter((rip) => rip.id !== id)), 600);
      }
      // Slight delay so user sees the ripple before the query fires
      setTimeout(() => onClick(term), 180);
    },
    [onClick, term],
  );

  return (
    /* Wrapper provides the tooltip context without extra DOM nodes */
    <div
      className="relative inline-block"
      onMouseEnter={() => setTooltipVisible(true)}
      onMouseLeave={() => setTooltipVisible(false)}
    >
      {/* ── Pill button ──────────────────────────────────────────────────────── */}
      <motion.button
        ref={pillRef}
        type="button"
        onClick={handleClick}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1,   opacity: 1 }}
        transition={{
          type:      'spring',
          stiffness: 380,
          damping:   22,
          delay:     0.05 + index * 0.07,
        }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        aria-label={`Explore concept: ${term} (${config.label})`}
        className={cn(
          // Base
          'relative overflow-hidden inline-flex items-center gap-1.5 rounded-full',
          'border px-3 py-1 text-xs font-semibold cursor-pointer',
          'transition-colors duration-200 select-none outline-none',
          // Shimmer effect (defined in globals.css)
          'pill-shimmer',
          // Focus ring
          'focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          config.classes,
          config.ring,
        )}
      >
        {/* Difficulty dot */}
        <span
          className="h-1.5 w-1.5 rounded-full opacity-70 shrink-0"
          style={{ background: config.glow.replace('0.35', '1').replace('rgba', 'rgb').replace(/,\s*\d+\)/, ')') }}
          aria-hidden
        />
        {term}

        {/* ── Ripple layers ─────────────────────────────────────────────────── */}
        {ripples.map(({ id, x, y }) => (
          <motion.span
            key={id}
            className="pointer-events-none absolute rounded-full"
            style={{
              left:   x,
              top:    y,
              translateX: '-50%',
              translateY: '-50%',
              background: config.glow,
            }}
            initial={{ width: 0, height: 0, opacity: 0.7 }}
            animate={{ width: 120, height: 120, opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            aria-hidden
          />
        ))}
      </motion.button>

      {/* ── Tooltip ──────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {tooltipVisible && reason && (
          <motion.div
            role="tooltip"
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1   }}
            exit={{ opacity: 0,   y: 4, scale: 0.95 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className={cn(
              // Position above the pill
              'absolute bottom-full left-1/2 -translate-x-1/2 mb-2',
              // Styling
              'z-tooltip w-52 rounded-xl border border-white/[0.08]',
              'bg-navy-800/95 backdrop-blur-md px-3 py-2.5 shadow-card',
              'pointer-events-none',
            )}
          >
            {/* Arrow */}
            <div className="absolute left-1/2 -translate-x-1/2 -bottom-[5px] h-2.5 w-2.5
                            rotate-45 border-b border-r border-white/[0.08] bg-navy-800" />

            {/* Difficulty badge */}
            <div className="flex items-center gap-1.5 mb-1">
              <span className={cn(
                'text-[9px] font-bold uppercase tracking-wider rounded-full px-1.5 py-0.5',
                'border', config.classes,
              )}>
                {config.label}
              </span>
            </div>

            {/* Reason text */}
            <p className="text-xs text-muted-foreground leading-relaxed">{reason}</p>

            {/* Click hint */}
            <p className="mt-1.5 text-[9px] text-muted-foreground/40 font-medium uppercase tracking-wider">
              Click to explore →
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
