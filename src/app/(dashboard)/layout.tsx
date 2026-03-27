'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Sidebar from '@/components/layout/Sidebar';
import { FM_DURATION_NORMAL } from '@/lib/constants';

// ─── Dashboard Layout ─────────────────────────────────────────────────────────

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh w-full overflow-hidden">
      {/* ── Sidebar ──────────────────────────────────────────────────────────── */}
      <Sidebar />

      {/* ── Main content ─────────────────────────────────────────────────────── */}
      <motion.main
        className="flex flex-1 flex-col min-w-0 overflow-hidden"
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: FM_DURATION_NORMAL, ease: 'easeOut', delay: 0.1 }}
      >
        {children}
      </motion.main>
    </div>
  );
}
