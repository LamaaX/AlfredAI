'use client';

import React, {
  useEffect, useRef, useCallback, forwardRef, useImperativeHandle, useState,
} from 'react';
import ReactFlow, {
  Background, BackgroundVariant, Controls, MiniMap,
  Handle, Position,
  BaseEdge, getBezierPath,
  useNodesState, useEdgesState,
  applyNodeChanges, applyEdgeChanges,
  type NodeProps, type EdgeProps,
  type NodeChange, type EdgeChange,
  type ReactFlowInstance,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { motion } from 'framer-motion';
import dagre            from '@dagrejs/dagre';
import { cn }           from '@/lib/utils';
import { useGraphStore } from '@/stores/graph.store';
import type { ConceptNodeData, ConceptNode, ConceptEdge } from '@/stores/graph.store';

// ─── Layout constants ─────────────────────────────────────────────────────────

const NODE_W = 190;
const NODE_H = 58;

// ─── Dagre auto-layout ────────────────────────────────────────────────────────

function getLayoutedElements(
  nodes: ConceptNode[],
  edges: ConceptEdge[],
  direction: 'TB' | 'LR' = 'TB',
): { nodes: ConceptNode[]; edges: ConceptEdge[] } {
  if (nodes.length === 0) return { nodes, edges };

  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: direction, nodesep: 70, ranksep: 90, marginx: 24, marginy: 24 });

  nodes.forEach((n) => g.setNode(n.id, { width: NODE_W, height: NODE_H }));
  edges.forEach((e) => g.setEdge(e.source, e.target));

  dagre.layout(g);

  return {
    nodes: nodes.map((n) => {
      const { x, y } = g.node(n.id);
      return { ...n, position: { x: x - NODE_W / 2, y: y - NODE_H / 2 } };
    }),
    edges,
  };
}

// ─── Difficulty colour maps ───────────────────────────────────────────────────

const DIFF_STYLES: Record<
  ConceptNodeData['difficulty'],
  { border: string; bg: string; text: string; dot: string; minimap: string }
> = {
  1: {
    border:  'border-teal-500/50',
    bg:      'bg-teal-500/10',
    text:    'text-teal-200',
    dot:     'bg-teal-400',
    minimap: '#00B4B4',
  },
  2: {
    border:  'border-amber-500/50',
    bg:      'bg-amber-500/10',
    text:    'text-amber-200',
    dot:     'bg-amber-400',
    minimap: '#F59E0B',
  },
  3: {
    border:  'border-purple-500/50',
    bg:      'bg-purple-500/10',
    text:    'text-purple-200',
    dot:     'bg-purple-400',
    minimap: '#7C00FF',
  },
};

// ─── Custom concept node ──────────────────────────────────────────────────────

function ConceptNode({ data, selected }: NodeProps<ConceptNodeData>) {
  const s         = DIFF_STYLES[data.difficulty];
  const markSeen  = useGraphStore((st) => st.markNodeSeen);

  return (
    // Outer div provides the React Flow handle anchors
    <div className="relative" style={{ width: NODE_W, height: NODE_H }}>
      <Handle type="target" position={Position.Top}
        className="!w-2 !h-2 !bg-border !border-border" />

      {/* Animated card — springs in from scale 0.6 only when isNew */}
      <motion.div
        initial={data.isNew ? { scale: 0.6, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 26, delay: 0.05 }}
        onAnimationComplete={() => { if (data.isNew) markSeen(data.label); }}
        className={cn(
          'flex items-center gap-2.5 h-full px-3 py-2',
          'rounded-xl border backdrop-blur-sm cursor-pointer select-none',
          'transition-all duration-200',
          s.border, s.bg,
          selected && 'ring-2 ring-white/20',
          data.isActive && 'ring-2 ring-purple-400/60 shadow-[0_0_12px_rgba(124,0,255,0.4)]',
        )}
      >
        {/* Difficulty dot */}
        <span className={cn('h-2 w-2 rounded-full shrink-0', s.dot)} aria-hidden />

        {/* Label */}
        <span className={cn('text-xs font-semibold truncate flex-1', s.text)}>
          {data.label}
        </span>

        {/* Depth badge */}
        <span className="text-[9px] font-mono font-bold opacity-50 shrink-0">
          L{data.depth}
        </span>
      </motion.div>

      <Handle type="source" position={Position.Bottom}
        className="!w-2 !h-2 !bg-border !border-border" />
    </div>
  );
}

// ─── Custom drawing edge ──────────────────────────────────────────────────────
// SVG stroke-dashoffset animation gives the "edge draws itself" effect.

function DrawingEdge({
  id, sourceX, sourceY, targetX, targetY,
  sourcePosition, targetPosition,
  style = {},
  markerEnd,
  data,
}: EdgeProps<{ isNew?: boolean }>) {
  const [edgePath] = getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition });

  return (
    <BaseEdge
      id={id}
      path={edgePath}
      markerEnd={markerEnd}
      style={{
        stroke:           'hsl(var(--border))',
        strokeWidth:      1.5,
        strokeDasharray:  5000,
        ...style,
      }}
    />
  );
}

// ─── Node / edge type registries (stable refs — declared outside component) ──

const NODE_TYPES = { concept: ConceptNode } as const;
const EDGE_TYPES = { drawing: DrawingEdge } as const;

// ─── Public ref API ───────────────────────────────────────────────────────────

export interface KnowledgeGraphRef {
  exportAsPng:  () => Promise<void>;
  fitView:      () => void;
  resetGraph:   () => void;
}

export interface KnowledgeGraphProps {
  /** Called when a node is clicked and the user wants to re-open that concept */
  onNodeClick?: (term: string) => void;
}

// ─── Component ───────────────────────────────────────────────────────────────

const KnowledgeGraph = forwardRef<KnowledgeGraphRef, KnowledgeGraphProps>(
  function KnowledgeGraph({ onNodeClick }, ref) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [rfInstance, setRfInstance] = useState<ReactFlowInstance | null>(null);

    // ── Zustand state ────────────────────────────────────────────────────────
    const storeNodes     = useGraphStore((s) => s.nodes);
    const storeEdges     = useGraphStore((s) => s.edges);
    const setActiveNode  = useGraphStore((s) => s.setActiveNode);
    const resetGraphStore = useGraphStore((s) => s.resetGraph);

    // ── Local React Flow state ───────────────────────────────────────────────
    const [rfNodes, setRfNodes, onNodesChange] = useNodesState<ConceptNodeData>([]);
    const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState([]);

    // Track previous node count so we only re-layout on ADD (not drag)
    const prevNodeCountRef = useRef(0);
    const prevEdgeCountRef = useRef(0);

    useEffect(() => {
      const nodeAdded = storeNodes.length !== prevNodeCountRef.current;
      const edgeAdded = storeEdges.length !== prevEdgeCountRef.current;

      if (nodeAdded || edgeAdded) {
        prevNodeCountRef.current = storeNodes.length;
        prevEdgeCountRef.current = storeEdges.length;

        const { nodes: layouted, edges: layoutedEdges } =
          getLayoutedElements(storeNodes, storeEdges);

        setRfNodes(layouted);
        setRfEdges(layoutedEdges);

        // Fit view after layout settles
        setTimeout(() => rfInstance?.fitView({ padding: 0.2, duration: 500 }), 80);
      }
    }, [storeNodes, storeEdges, rfInstance, setRfNodes, setRfEdges]);

    // ── Propagate drag-repositioned nodes back (without layout) ─────────────
    const handleNodesChange = useCallback(
      (changes: NodeChange[]) => {
        const updated = applyNodeChanges(changes, rfNodes) as ConceptNode[];
        setRfNodes(updated);
        onNodesChange(changes);
      },
      [rfNodes, setRfNodes, onNodesChange],
    );

    const handleEdgesChange = useCallback(
      (changes: EdgeChange[]) => {
        onEdgesChange(changes);
      },
      [onEdgesChange],
    );

    // ── Node click handler ───────────────────────────────────────────────────
    const handleNodeClick = useCallback(
      (_: React.MouseEvent, node: ConceptNode) => {
        setActiveNode(node.id);
        onNodeClick?.(node.data.label);
      },
      [setActiveNode, onNodeClick],
    );

    // ── Exposed API ──────────────────────────────────────────────────────────
    useImperativeHandle(ref, () => ({
      exportAsPng: async () => {
        if (!containerRef.current) return;
        try {
          const { toPng } = await import('html-to-image');
          const dataUrl = await toPng(containerRef.current, {
            backgroundColor: 'hsl(222, 47%, 5%)',
            cacheBust:       true,
            pixelRatio:      2,
          });
          const link      = document.createElement('a');
          link.download   = `rue-knowledge-graph-${Date.now()}.png`;
          link.href       = dataUrl;
          link.click();
        } catch (err) {
          console.error('[KnowledgeGraph] PNG export failed:', err);
        }
      },

      fitView: () => {
        rfInstance?.fitView({ padding: 0.2, duration: 600 });
      },

      resetGraph: () => {
        resetGraphStore();
        setRfNodes([]);
        setRfEdges([]);
        prevNodeCountRef.current = 0;
        prevEdgeCountRef.current = 0;
      },
    }), [rfInstance, resetGraphStore, setRfNodes, setRfEdges]);

    // ── Render ───────────────────────────────────────────────────────────────
    return (
      <div ref={containerRef} className="h-full w-full">
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          onNodesChange={handleNodesChange}
          onEdgesChange={handleEdgesChange}
          onNodeClick={handleNodeClick}
          onInit={setRfInstance}
          nodeTypes={NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          defaultEdgeOptions={{ type: 'drawing', animated: false }}
          fitView
          fitViewOptions={{ padding: 0.25 }}
          minZoom={0.2}
          maxZoom={2.5}
          proOptions={{ hideAttribution: true }}
          className="bg-transparent"
        >
          {/* Subtle dot-grid background */}
          <Background
            variant={BackgroundVariant.Dots}
            gap={24}
            size={1}
            color="hsl(var(--border))"
          />

          {/* Built-in controls (fit/zoom) — styled in globals.css */}
          <Controls showInteractive={false} />

          {/* Mini-map */}
          <MiniMap
            nodeColor={(node) => {
              const d = (node.data as ConceptNodeData)?.difficulty ?? 1;
              return DIFF_STYLES[d]?.minimap ?? '#7C00FF';
            }}
            maskColor="rgba(5,8,20,0.6)"
            position="bottom-right"
          />
        </ReactFlow>
      </div>
    );
  },
);

KnowledgeGraph.displayName = 'KnowledgeGraph';
export default KnowledgeGraph;
