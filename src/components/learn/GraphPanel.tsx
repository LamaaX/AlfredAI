'use client';

import React, { useRef, useCallback, useState } from 'react';
import dynamic          from 'next/dynamic';
import { motion }       from 'framer-motion';
import {
  Network, Download, Maximize2, RotateCcw,
  Loader2, Layers,
} from 'lucide-react';
import { Badge }        from '@/components/ui/badge';
import { Separator }    from '@/components/ui/separator';
import { useGraphStore } from '@/stores/graph.store';
import type { KnowledgeGraphRef, KnowledgeGraphProps } from '@/components/learn/KnowledgeGraph';

// ─── Dynamic imports (SSR-safe) ──────────────────────────────────────────────
// React Flow + Three.js both use browser-only APIs.

const KnowledgeGraph = dynamic(
  () => import('@/components/learn/KnowledgeGraph'),
  {
    ssr:     false,
    loading: () => <GraphSkeleton />,
  },
);

const ConceptSphere = dynamic(
  () => import('@/components/learn/ConceptSphere'),
  { ssr: false },
);

// ─── Loading skeleton ─────────────────────────────────────────────────────────

function GraphSkeleton() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <Loader2 className="h-6 w-6 text-muted-foreground/40 animate-spin" />
    </div>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

export interface GraphPanelProps {
  /** Called when the user clicks a node to re-surface that concept */
  onNodeClick?: KnowledgeGraphProps['onNodeClick'];
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * GraphPanel — full right-column panel wrapping KnowledgeGraph.
 *
 * Header:  title + live node/edge count badges + control buttons
 * Body:    KnowledgeGraph canvas (React Flow + dagre)
 *
 * Buttons:
 *   - Fit view       → calls graphRef.fitView()
 *   - Export PNG     → calls graphRef.exportAsPng() (html-to-image)
 *   - Reset graph    → calls graphRef.resetGraph() + clears Zustand store
 */
export default function GraphPanel({ onNodeClick }: GraphPanelProps) {
  const graphRef    = useRef<KnowledgeGraphRef>(null);
  const [exporting, setExporting] = useState(false);

  const nodeCount = useGraphStore((s) => s.nodes.length);
  const edgeCount = useGraphStore((s) => s.edges.length);

  // ── Actions ────────────────────────────────────────────────────────────────
  const handleFitView = useCallback(() => {
    graphRef.current?.fitView();
  }, []);

  const handleExport = useCallback(async () => {
    setExporting(true);
    try {
      await graphRef.current?.exportAsPng();
    } finally {
      setExporting(false);
    }
  }, []);

  const handleReset = useCallback(() => {
    graphRef.current?.resetGraph();
  }, []);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <motion.aside
      initial={{ x: 40, opacity: 0 }}
      animate={{ x: 0,  opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="hidden md:flex h-full w-[320px] shrink-0 flex-col border-l border-border
                 bg-navy-900/80 backdrop-blur-xl overflow-hidden"
      aria-label="Knowledge graph panel"
    >
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2.5 px-4 py-3.5 shrink-0">
        {/* Icon */}
        <div className="flex h-8 w-8 items-center justify-center rounded-lg
                        bg-teal-500/15 text-teal-400 shrink-0">
          <Network className="h-4 w-4" />
        </div>

        {/* Title */}
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-sm font-semibold text-foreground leading-none">
            Knowledge Graph
          </h2>
          <p className="text-[10px] text-muted-foreground/60 mt-0.5">
            Powered by React Flow · dagre
          </p>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-1 shrink-0">
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5">
            {nodeCount}N
          </Badge>
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5">
            {edgeCount}E
          </Badge>
        </div>
      </div>

      {/* ── Toolbar ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 px-4 pb-3 shrink-0">
        {/* Fit view */}
        <ToolButton onClick={handleFitView} label="Fit view" disabled={nodeCount === 0}>
          <Maximize2 className="h-3.5 w-3.5" />
        </ToolButton>

        {/* Export PNG */}
        <ToolButton
          onClick={handleExport}
          label="Export as PNG"
          disabled={nodeCount === 0 || exporting}
        >
          {exporting
            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
            : <Download className="h-3.5 w-3.5" />
          }
        </ToolButton>

        {/* Reset */}
        <ToolButton onClick={handleReset} label="Reset graph" disabled={nodeCount === 0}>
          <RotateCcw className="h-3.5 w-3.5" />
        </ToolButton>

        {/* Spacer + node count label */}
        <span className="ml-auto text-[10px] text-muted-foreground/40 tabular-nums">
          {nodeCount === 0 ? 'Empty' : `${nodeCount} node${nodeCount !== 1 ? 's' : ''}`}
        </span>
      </div>

      <Separator />

      {/* ── Concept Sphere (appears once concepts are explored) ────────────── */}
      <div className="shrink-0 py-2">
        <ConceptSphere />
      </div>

      {/* ── Graph canvas ─────────────────────────────────────────────────────── */}
      <div className="relative flex-1 overflow-hidden">
        {nodeCount === 0 ? (
          <EmptyGraphState />
        ) : (
          <KnowledgeGraph
            ref={graphRef}
            onNodeClick={onNodeClick}
          />
        )}
      </div>

      {/* ── Legend ──────────────────────────────────────────────────────────── */}
      <div className="shrink-0 border-t border-border px-4 py-3">
        <p className="text-[9px] text-muted-foreground/50 mb-2 uppercase tracking-widest font-semibold">
          Difficulty legend
        </p>
        <div className="flex items-center gap-4">
          {[
            { color: 'bg-teal-400',   label: 'Beginner'     },
            { color: 'bg-amber-400',  label: 'Intermediate' },
            { color: 'bg-purple-400', label: 'Advanced'     },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-1.5">
              <div className={`h-1.5 w-1.5 rounded-full ${item.color} opacity-70`} />
              <span className="text-[10px] text-muted-foreground/60">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.aside>
  );
}

// ─── Toolbar button ───────────────────────────────────────────────────────────

function ToolButton({
  children,
  onClick,
  label,
  disabled,
}: {
  children: React.ReactNode;
  onClick:  () => void;
  label:    string;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex h-7 w-7 items-center justify-center rounded-lg
                 text-muted-foreground/60 hover:text-foreground
                 hover:bg-white/[0.06] transition-colors duration-150
                 disabled:opacity-30 disabled:cursor-not-allowed outline-none
                 focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </button>
  );
}

// ─── Empty state (shown until first node is added) ────────────────────────────

function EmptyGraphState() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      {/* Dot-mesh background */}
      <div className="absolute inset-0 bg-dot-mesh opacity-25" aria-hidden />

      {/* Axis lines */}
      <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r
                      from-transparent via-border/50 to-transparent" aria-hidden />
      <div className="absolute inset-y-0 left-1/2 w-px bg-gradient-to-b
                      from-transparent via-border/50 to-transparent" aria-hidden />

      {/* Ghost nodes */}
      {GHOST_NODES.map((g) => (
        <motion.div
          key={g.id}
          className={`absolute rounded-full border border-dashed opacity-15 ${g.border}`}
          style={{ width: g.size, height: g.size, top: g.top, left: g.left }}
          animate={{ opacity: [0.1, 0.22, 0.1] }}
          transition={{ duration: 3 + g.id * 0.6, repeat: Infinity, ease: 'easeInOut', delay: g.id * 0.45 }}
        />
      ))}

      {/* Center message */}
      <div className="relative z-10 flex flex-col items-center gap-3 text-center px-6">
        <motion.div
          className="flex h-10 w-10 items-center justify-center rounded-xl
                     bg-teal-500/10 text-teal-400/50"
          animate={{ rotate: [0, 8, -8, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Layers className="h-5 w-5" />
        </motion.div>
        <div>
          <p className="text-sm font-medium text-muted-foreground/50">
            Your concept map grows here
          </p>
          <p className="mt-1 text-xs text-muted-foreground/30 leading-relaxed">
            Ask a question to add the first node.
          </p>
        </div>
      </div>
    </div>
  );
}

const GHOST_NODES = [
  { id: 1, size: 48, top: '18%', left: '22%', border: 'border-purple-500' },
  { id: 2, size: 36, top: '32%', left: '62%', border: 'border-teal-500'   },
  { id: 3, size: 54, top: '56%', left: '38%', border: 'border-purple-500' },
  { id: 4, size: 30, top: '68%', left: '68%', border: 'border-teal-400'   },
] as const;
