'use client';

import React, { useState, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Zap, Sparkles,
  BookOpen, ChevronRight, BrainCircuit,
  LogOut, Network, X, Layers,
} from 'lucide-react';
import { ScrollArea }         from '@/components/ui/scroll-area';
import { Separator }          from '@/components/ui/separator';
import { Badge }              from '@/components/ui/badge';
import QueryInput             from '@/components/learn/QueryInput';
import AnswerStream           from '@/components/learn/AnswerStream';
import GraphPanel             from '@/components/learn/GraphPanel';
import QuizCard               from '@/components/learn/QuizCard';
import SessionSummary         from '@/components/learn/SessionSummary';
import ComprehensionScore     from '@/components/learn/ComprehensionScore';
import { useStream }          from '@/hooks/useStream';
import { useGraphStore }      from '@/stores/graph.store';
import { useSessionStore }    from '@/stores/session.store';
import { APP_NAME }           from '@/lib/constants';

// ─── Types (data shapes for future wiring) ────────────────────────────────────

interface Concept {
  id:    string;
  name:  string;
  depth: 1 | 2 | 3 | 4 | 5;
}

type DepthLabel = 'Surface' | 'Shallow' | 'Moderate' | 'Deep' | 'Expert';

const DEPTH_LABELS: DepthLabel[] = ['Surface', 'Shallow', 'Moderate', 'Deep', 'Expert'];
const DEPTH_COLORS: Record<number, string> = {
  1: 'border-gray-500/30   bg-gray-500/10   text-gray-400',
  2: 'border-teal-500/30   bg-teal-500/10   text-teal-400',
  3: 'border-teal-500/40   bg-teal-500/15   text-teal-300',
  4: 'border-purple-500/40 bg-purple-500/15 text-purple-300',
  5: 'border-purple-500/60 bg-purple-500/25 text-purple-200',
};

// ScoreRing removed — replaced by <ComprehensionScore> in LeftPanel

// ─── Left Panel ───────────────────────────────────────────────────────────────

function LeftPanel({
  concepts,
  score,
  onEndSession,
}: {
  concepts:     Concept[];
  score:        number;
  onEndSession: () => void;
}) {
  return (
    <motion.aside
      initial={{ x: -40, opacity: 0 }}
      animate={{ x: 0,   opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="flex h-full w-14 md:w-[280px] shrink-0 flex-col border-r border-border
                 bg-navy-900/80 backdrop-blur-xl overflow-hidden transition-all duration-300"
      aria-label="Explored concepts"
    >
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 py-4 shrink-0">
        {/* Brand mark */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg shrink-0
                          bg-gradient-to-br from-purple-500 to-teal-500 shadow-glow-sm">
            <Zap className="h-4 w-4 text-white" />
          </div>
          <span className="hidden md:block font-display font-bold text-sm text-gradient-primary">
            {APP_NAME}
          </span>
        </div>

        {/* Comprehension score — live from session store */}
        <ComprehensionScore
          score={score}
          size="sm"
          showLabel={false}
        />
      </div>

      <Separator />

      {/* ── Section label (hidden on mobile icon strip) ─────────────────────── */}
      <div className="hidden md:flex items-center justify-between px-5 py-3 shrink-0">
        <span className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
          Explored Concepts
        </span>
        <span className="text-2xs text-muted-foreground/50">{concepts.length}</span>
      </div>

      {/* ── Concept list (hidden on mobile icon strip, shown md+) ──────────── */}
      <ScrollArea className="hidden md:flex flex-1 flex-col px-2 thin-scrollbar">

        {concepts.length === 0 ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl
                            bg-purple-500/10 text-purple-500/50">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Start exploring…
              </p>
              <p className="mt-1 text-xs text-muted-foreground/50 leading-relaxed">
                Concepts you ask about will appear here, organised by depth.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-1 pb-4">
            {concepts.map((concept, idx) => (
              <ConceptItem key={concept.id} concept={concept} index={idx} />
            ))}
          </div>
        )}
      </ScrollArea>

      {/* ── Session footer ─────────────────────────────────────────────────── */}
      <div className="shrink-0 border-t border-border px-2 md:px-4 py-3 space-y-2">
        {/* Depth dots (hidden in icon strip) */}
        <div className="hidden md:flex items-center justify-between text-xs text-muted-foreground/60">
          <span>Session depth</span>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((d) => (
              <div
                key={d}
                className={`h-1.5 w-1.5 rounded-full transition-all duration-300
                  ${d <= Math.ceil(concepts.length / 2)
                    ? 'bg-purple-400/60'
                    : 'bg-border/50'}`}
              />
            ))}
          </div>
        </div>
        {/* End Session button — icon only on mobile, full label on md+ */}
        <button
          type="button"
          onClick={onEndSession}
          className="flex w-full items-center justify-center gap-2 rounded-xl
                     border border-border py-2 text-xs font-medium
                     text-muted-foreground/70 hover:border-red-500/30
                     hover:text-red-400 hover:bg-red-500/5
                     transition-all duration-200"
          aria-label="End session"
          title="End session"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden md:inline">End Session</span>
        </button>
      </div>
    </motion.aside>
  );
}

/** Individual concept row — animates in from left, staggered by index */
function ConceptItem({ concept, index }: { concept: Concept; index: number }) {
  return (
    <button
      className="concept-item-enter group flex items-center justify-between rounded-lg px-3 py-2.5
                 hover:bg-white/[0.04] transition-colors duration-150 text-left w-full"
      style={{ animationDelay: `${index * 55}ms` }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="h-1.5 w-1.5 rounded-full shrink-0 bg-purple-400/70" />
        <span className="text-sm text-foreground/80 group-hover:text-foreground
                         truncate transition-colors duration-150">
          {concept.name}
        </span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0 ml-2">
        <span className={`inline-flex items-center rounded-full border px-2 py-0.5
                          text-[10px] font-medium ${DEPTH_COLORS[concept.depth]}`}>
          {DEPTH_LABELS[concept.depth - 1]}
        </span>
        <ChevronRight className="h-3 w-3 text-muted-foreground/0
                                 group-hover:text-muted-foreground
                                 transition-all duration-150" />
      </div>
    </button>
  );
}

// ─── Center Panel (WIRED) ────────────────────────────────────────────────────

function CenterPanel({
  depth,
  onDepthChange,
  onConceptClick,
  onQuerySubmit,
}: {
  depth:           number;
  onDepthChange:   (d: number) => void;
  onConceptClick:  (term: string) => void;
  onQuerySubmit:   (query: string) => void;
}) {
  const { text, isStreaming, error, result, startStream } = useStream();

  const handleSubmit = useCallback(
    (query: string) => {
      onQuerySubmit(query);
      startStream({
        url:  '/api/ask',
        body: {
          query,
          depth,
          exploredConcepts: [],   // will inject from store in Prompt 7+
        },
      });
    },
    [depth, startStream, onQuerySubmit],
  );

  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
      className="flex flex-1 flex-col min-w-0 h-full overflow-hidden"
      aria-label="Query and answer area"
    >
      {/* Real query input with voice + animations */}
      <QueryInput
        onSubmit={handleSubmit}
        isLoading={isStreaming}
        isStreaming={isStreaming}
        depth={depth}
        onDepthChange={onDepthChange}
      />

      {/* Streaming answer + concept pills */}
      <AnswerStream
        text={text}
        isStreaming={isStreaming}
        error={error}
        result={result}
        onConceptClick={onConceptClick}
      />
    </motion.main>
  );
}

/** Animated placeholder shown before any query is made — only shown when AnswerStream is empty */
function CenterEmptyState() {
  return (
    <div className="flex h-full min-h-[400px] flex-col items-center justify-center
                    gap-8 text-center">
      {/* Animated concentric rings */}
      <div className="relative flex h-24 w-24 items-center justify-center">
        <motion.div
          className="absolute inset-0 rounded-full border border-purple-500/10"
          animate={{ scale: [1, 1.15, 1], opacity: [0.4, 0.15, 0.4] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute inset-3 rounded-full border border-purple-500/20"
          animate={{ scale: [1, 1.12, 1], opacity: [0.6, 0.3, 0.6] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
        />
        <motion.div
          className="absolute inset-6 rounded-full border border-purple-500/30"
          animate={{ scale: [1, 1.08, 1], opacity: [0.8, 0.45, 0.8] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
        />
        <div className="relative z-10 flex h-10 w-10 items-center justify-center
                        rounded-full bg-purple-500/15 text-purple-400">
          <BrainCircuit className="h-5 w-5" />
        </div>
      </div>

      <div className="max-w-sm">
        <h2 className="font-display text-lg font-semibold text-foreground mb-2">
          Ready to go deep
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Type a question or concept above — or use your voice.
          Four AI agents will collaborate to build a layered, recursive answer.
        </p>
      </div>

      {/* Suggestion chips */}
      <div className="flex flex-wrap gap-2 justify-center max-w-lg">
        {[
          'How does recursion work?',
          'Explain transformers',
          'What is entropy?',
          'Quantum entanglement',
        ].map((suggestion, i) => (
          <motion.button
            key={suggestion}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.6 + i * 0.1, ease: 'easeOut' }}
            className="rounded-full border border-border bg-white/[0.03] px-3.5 py-1.5
                       text-xs text-muted-foreground hover:border-purple-500/30
                       hover:bg-purple-500/10 hover:text-purple-300
                       transition-all duration-200"
          >
            {suggestion}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

// ─── Right Panel ──────────────────────────────────────────────────────────────

function RightPanel() {
  return (
    <motion.aside
      initial={{ x: 40, opacity: 0 }}
      animate={{ x: 0,  opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="flex h-full w-[320px] shrink-0 flex-col border-l border-border
                 bg-navy-900/80 backdrop-blur-xl overflow-hidden"
      aria-label="Knowledge graph panel"
    >
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2.5 px-5 py-4 shrink-0">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg
                        bg-teal-500/15 text-teal-400">
          <Network className="h-4 w-4" />
        </div>
        <div>
          <h2 className="font-display text-sm font-semibold text-foreground">
            Knowledge Graph
          </h2>
          <p className="text-[10px] text-muted-foreground/60">
            Powered by React Flow
          </p>
        </div>

        {/* Node/edge count badges */}
        <div className="ml-auto flex items-center gap-1.5">
          <Badge variant="outline" className="text-[10px] px-1.5 py-0">
            0 nodes
          </Badge>
        </div>
      </div>

      <Separator />

      {/* ── Graph canvas area ────────────────────────────────────────────────── */}
      <div className="relative flex-1 overflow-hidden">
        {/* Graph will render here in Prompt 5+ */}
        <GraphEmptyState />
      </div>

      {/* ── Legend footer ────────────────────────────────────────────────────── */}
      <div className="shrink-0 border-t border-border px-5 py-3">
        <p className="text-[10px] text-muted-foreground/50 mb-2 uppercase tracking-widest">
          Legend
        </p>
        <div className="flex flex-col gap-1.5">
          {[
            { color: 'bg-purple-500', label: 'Concept node' },
            { color: 'bg-teal-500',   label: 'Connection'   },
            { color: 'bg-amber-500',  label: 'Unresolved'   },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-2">
              <div className={`h-2 w-2 rounded-full ${item.color} opacity-60`} />
              <span className="text-xs text-muted-foreground/60">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.aside>
  );
}

/** Faint grid empty state shown before any graph data arrives */
function GraphEmptyState() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      {/* Dot-mesh grid */}
      <div
        className="absolute inset-0 bg-dot-mesh opacity-30"
        aria-hidden
      />

      {/* Axis lines */}
      <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r
                      from-transparent via-border/60 to-transparent" aria-hidden />
      <div className="absolute inset-y-0 left-1/2 w-px bg-gradient-to-b
                      from-transparent via-border/60 to-transparent" aria-hidden />

      {/* Placeholder nodes — ghost circles */}
      {GHOST_NODES.map((node) => (
        <motion.div
          key={node.id}
          className={`absolute flex items-center justify-center rounded-full
                      border border-dashed ${node.color} opacity-20`}
          style={{ width: node.size, height: node.size,
                   top: node.top, left: node.left }}
          animate={{ opacity: [0.15, 0.30, 0.15] }}
          transition={{
            duration: 3 + node.id * 0.7,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: node.id * 0.5,
          }}
        />
      ))}

      {/* Center content */}
      <div className="relative z-10 flex flex-col items-center gap-3 text-center px-6">
        <motion.div
          className="flex h-10 w-10 items-center justify-center rounded-xl
                     bg-border/30 text-muted-foreground/40"
          animate={{ rotate: [0, 6, -6, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Layers className="h-5 w-5" />
        </motion.div>
        <div>
          <p className="text-sm font-medium text-muted-foreground/50">
            Your concept map grows here
          </p>
          <p className="mt-1 text-xs text-muted-foreground/30 leading-relaxed">
            Each question adds nodes and edges to your live knowledge graph.
          </p>
        </div>
        {/* Animated suggestion icon */}
        <motion.div
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          className="mt-1"
        >
          <Sparkles className="h-4 w-4 text-purple-500/30" />
        </motion.div>
      </div>
    </div>
  );
}

/** Static ghost node positions for the empty state visualisation */
const GHOST_NODES = [
  { id: 1, size: 48, top: '15%', left: '20%', color: 'border-purple-500' },
  { id: 2, size: 36, top: '30%', left: '65%', color: 'border-teal-500'   },
  { id: 3, size: 56, top: '55%', left: '35%', color: 'border-purple-500' },
  { id: 4, size: 32, top: '70%', left: '70%', color: 'border-teal-500'   },
  { id: 5, size: 28, top: '20%', left: '80%', color: 'border-purple-400' },
] as const;

// ─── Page ─────────────────────────────────────────────────────────────────────

/** Concept as tracked in the left-panel explored list */
interface ExploredConcept extends Concept {
  /** ISO timestamp of when this was first explored */
  exploredAt: string;
}

export default function LearnPage() {
  const [explored,      setExplored]      = useState<ExploredConcept[]>([]);
  const [depth,         setDepth]         = useState<number>(2);
  const [quizConcept,   setQuizConcept]   = useState<string | null>(null);
  const [showSummary,   setShowSummary]   = useState(false);
  const [mobileGraph,   setMobileGraph]   = useState(false);
  const quizCooldownRef = useRef(false);

  // Zustand stores
  const addGraphNode   = useGraphStore((s) => s.addNode);
  const addGraphEdge   = useGraphStore((s) => s.addEdge);
  const sessionScore   = useSessionStore((s) => s.comprehensionScore);
  const addConcept     = useSessionStore((s) => s.addConcept);

  /**
   * Add a concept to the left-panel list AND the knowledge graph.
   * If parentId is provided, also add an edge from parent → this node.
   */
  const addConceptToGraph = useCallback(
    (term: string, conceptDepth: number, parentId: string | null) => {
      const nodeId   = `concept-${term.toLowerCase().replace(/\s+/g, '-')}`;
      const difficulty: 1 | 2 | 3 =
        conceptDepth <= 2 ? 1 : conceptDepth <= 3 ? 2 : 3;

      addGraphNode({
        id:       nodeId,
        type:     'concept',
        position: { x: 0, y: 0 },  // dagre will override
        data: {
          label:      term,
          difficulty,
          depth:      conceptDepth,
          isActive:   false,
          isNew:      true,
          parentId,
        },
      });

      if (parentId) {
        addGraphEdge({
          id:     `e-${parentId}-${nodeId}`,
          source: parentId,
          target: nodeId,
          type:   'drawing',
          data:   { isNew: true },
        });
      }

      return nodeId;
    },
    [addGraphNode, addGraphEdge],
  );

  /** Maybe trigger a quiz (throttled by cooldown ref, fires when depth >= 2) */
  const maybeShowQuiz = useCallback((term: string, exploreDepth: number) => {
    if (exploreDepth >= 2 && !quizCooldownRef.current && !quizConcept) {
      quizCooldownRef.current = true;
      setTimeout(() => setQuizConcept(term), 800); // slight delay after answer renders
    }
  }, [quizConcept]);

  /** Called when a concept pill is clicked — fires a recursive sub-query */
  const handleConceptClick = useCallback(
    (term: string) => {
      const childDepth = Math.min(5, depth + 1);
      setExplored((prev: ExploredConcept[]) => {
        const already = prev.some((c: ExploredConcept) => c.name === term);
        if (already) return prev;
        const id = `${Date.now()}-${term}`;
        return [...prev, { id, name: term, depth: childDepth as Concept['depth'], exploredAt: new Date().toISOString() }];
      });
      addConcept(term);
      // Find parent node id (the last queried top-level concept)
      const parentId = explored.length > 0
        ? `concept-${explored[explored.length - 1].name.toLowerCase().replace(/\s+/g, '-')}`
        : null;
      addConceptToGraph(term, childDepth, parentId);
      maybeShowQuiz(term, explored.length + 1);
    },
    [depth, explored, addConceptToGraph, addConcept, maybeShowQuiz],
  );

  /** Called when user submits a new query */
  const handleQuerySubmit = useCallback((query: string) => {
    setExplored((prev: ExploredConcept[]) => {
      const already = prev.some((c: ExploredConcept) => c.name === query);
      if (already) return prev;
      const id = `${Date.now()}-${query}`;
      return [...prev, { id, name: query, depth: depth as Concept['depth'], exploredAt: new Date().toISOString() }];
    });
    addConcept(query);
    addConceptToGraph(query, depth, null);
    maybeShowQuiz(query, explored.length + 1);
  }, [depth, addConceptToGraph, addConcept, maybeShowQuiz, explored.length]);

  /** Called when user clicks a graph node — re-fires query for that concept */
  const handleGraphNodeClick = useCallback((term: string) => {
    handleConceptClick(term);
  }, [handleConceptClick]);

  /** Dismiss quiz and reset cooldown so another can appear later */
  const handleQuizClose = useCallback(() => {
    setQuizConcept(null);
    // Allow next quiz after exploring 2 more concepts
    setTimeout(() => { quizCooldownRef.current = false; }, 50);
  }, []);

  return (
    <div className="flex h-dvh w-full overflow-hidden">

      {/* ── LEFT — Concepts ─────────────────────────────────────────────────── */}
      <LeftPanel
        concepts={explored}
        score={sessionScore}
        onEndSession={() => setShowSummary(true)}
      />

      {/* ── CENTER — Query + Answer (fully wired) ────────────────────────────── */}
      <CenterPanel
        depth={depth}
        onDepthChange={setDepth}
        onConceptClick={handleConceptClick}
        onQuerySubmit={handleQuerySubmit}
      />

      {/* ── RIGHT — Live Knowledge Graph ──────────────────────────────────── */}
      <GraphPanel onNodeClick={handleGraphNodeClick} />

      {/* ── OVERLAY — Quiz card (slides up from center bottom) ────────────── */}
      {quizConcept && (
        <QuizCard
          concept={quizConcept}
          onClose={handleQuizClose}
        />
      )}

      {/* ── OVERLAY — Session summary modal ──────────────────────────────── */}
      {showSummary && (
        <SessionSummary onClose={() => setShowSummary(false)} />
      )}

      {/* ── MOBILE — Floating "Graph" FAB (visible below md only) ─────────── */}
      <button
        type="button"
        onClick={() => setMobileGraph(true)}
        aria-label="View knowledge graph"
        className="fixed bottom-5 right-5 z-overlay flex md:hidden
                   h-12 w-12 items-center justify-center rounded-full
                   bg-gradient-to-br from-purple-600 to-teal-500
                   shadow-glow text-white
                   transition-transform duration-200 active:scale-95"
      >
        <Network className="h-5 w-5" />
      </button>

      {/* ── MOBILE — Graph bottom-sheet overlay ───────────────────────── */}
      {mobileGraph && (
        <motion.div
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0,      opacity: 1 }}
          exit={{ y: '100%',    opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          className="fixed inset-0 z-modal flex flex-col md:hidden
                     bg-navy-900/95 backdrop-blur-xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Network className="h-4 w-4 text-teal-400" />
              Knowledge Graph
            </div>
            <button
              type="button"
              onClick={() => setMobileGraph(false)}
              aria-label="Close graph"
              className="flex h-8 w-8 items-center justify-center rounded-lg
                         text-muted-foreground hover:text-foreground
                         hover:bg-white/[0.06] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {/* Graph fills remaining space */}
          <div className="flex-1 overflow-hidden">
            <GraphPanel onNodeClick={handleGraphNodeClick} />
          </div>
        </motion.div>
      )}

    </div>
  );
}
