'use client';

// ─── PageTransition ──────────────────────────────────────────────────────────
//
// Wraps each page with a fade + slight Y-shift using Framer Motion
// AnimatePresence. Uses `usePathname()` as the AnimatePresence key so the
// old page exits and the new page enters on every route change.
//
// Usage: place INSIDE the RootLayout (which is a Server Component) so we can
// read children. This component is 'use client' so AnimatePresence + hooks work.

import { usePathname }        from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import React                  from 'react';

// ─── Variants ─────────────────────────────────────────────────────────────────

const PAGE_VARIANTS = {
  initial: { opacity: 0,  y: 10 },
  enter:   { opacity: 1,  y: 0  },
  exit:    { opacity: 0,  y: -6 },
};

const PAGE_TRANSITION = {
  duration: 0.28,
  ease: [0.25, 0.46, 0.45, 0.94] as const,
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        variants={PAGE_VARIANTS}
        initial="initial"
        animate="enter"
        exit="exit"
        transition={PAGE_TRANSITION}
        // "contents" makes the wrapper invisible to flex/grid layout
        style={{ display: 'contents' }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
