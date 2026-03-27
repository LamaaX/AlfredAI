// ═══════════════════════════════════════════════════════════════════════════
//  RUE+ — Graph Zustand Store
//  Persisted to sessionStorage so the graph survives full-page refreshes.
// ═══════════════════════════════════════════════════════════════════════════

import { create }                    from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Node, Edge }           from 'reactflow';

// ─── Node data shape ─────────────────────────────────────────────────────────

export interface ConceptNodeData {
  /** Display label (concept name) */
  label:      string;
  /** 1 = beginner/teal, 2 = intermediate/amber, 3 = advanced/purple */
  difficulty: 1 | 2 | 3;
  /** Exploration depth level (1–5) */
  depth:      number;
  /** True if this is the currently-selected node */
  isActive:   boolean;
  /** True on first render — drives the entrance animation */
  isNew:      boolean;
  /** Concept reason/description from the AI (used in tooltip) */
  reason?:    string;
  /** ID of the node that triggered this concept (null = root query) */
  parentId:   string | null;
}

export type ConceptNode = Node<ConceptNodeData>;
export type ConceptEdge = Edge;

// ─── Store shape ─────────────────────────────────────────────────────────────

export interface GraphState {
  /** React Flow node array */
  nodes:            ConceptNode[];
  /** React Flow edge array */
  edges:            ConceptEdge[];
  /** Concept names that have been added — for deduplication */
  exploredConcepts: string[];
  /** Currently-highlighted node id (null = none) */
  activeNodeId:     string | null;
}

export interface GraphActions {
  /** Add a concept node. No-op if a node with the same id already exists. */
  addNode: (node: ConceptNode) => void;
  /** Add an edge. No-op if an edge with the same id already exists. */
  addEdge: (edge: ConceptEdge) => void;
  /** Mark a node as no longer "new" so the entrance animation doesn't replay */
  markNodeSeen: (nodeId: string) => void;
  /** Reset every bit of graph state */
  resetGraph: () => void;
  /** Highlight a node (e.g. on click) */
  setActiveNode: (nodeId: string | null) => void;
  /** Bulk-update nodes (used after dagre layout in the component) */
  setNodes: (nodes: ConceptNode[]) => void;
  /** Bulk-update edges */
  setEdges: (edges: ConceptEdge[]) => void;
}

type GraphStore = GraphState & GraphActions;

// ─── Initial state ────────────────────────────────────────────────────────────

const INITIAL: GraphState = {
  nodes:            [],
  edges:            [],
  exploredConcepts: [],
  activeNodeId:     null,
};

// ─── Store ────────────────────────────────────────────────────────────────────

export const useGraphStore = create<GraphStore>()(
  persist(
    (set) => ({
      ...INITIAL,

      addNode: (node) =>
        set((s) => {
          // Deduplicate by id
          if (s.nodes.some((n) => n.id === node.id)) return s;
          const term = node.data.label;
          return {
            nodes:            [...s.nodes, node],
            exploredConcepts: s.exploredConcepts.includes(term)
              ? s.exploredConcepts
              : [...s.exploredConcepts, term],
          };
        }),

      addEdge: (edge) =>
        set((s) => ({
          edges: s.edges.some((e) => e.id === edge.id)
            ? s.edges
            : [...s.edges, edge],
        })),

      markNodeSeen: (nodeId) =>
        set((s) => ({
          nodes: s.nodes.map((n) =>
            n.id === nodeId ? { ...n, data: { ...n.data, isNew: false } } : n,
          ),
        })),

      resetGraph: () => set(INITIAL),

      setActiveNode: (nodeId) =>
        set((s) => ({
          activeNodeId: nodeId,
          nodes: s.nodes.map((n) => ({
            ...n,
            data: { ...n.data, isActive: n.id === nodeId },
          })),
        })),

      setNodes: (nodes) => set({ nodes }),
      setEdges: (edges) => set({ edges }),
    }),
    {
      name:    'rue-graph-store',
      storage: createJSONStorage(() => sessionStorage),
      // Only persist the data arrays, not transient UI flags
      partialize: (s) => ({
        nodes:            s.nodes.map((n) => ({
          ...n,
          data: { ...n.data, isNew: false, isActive: false },
        })),
        edges:            s.edges,
        exploredConcepts: s.exploredConcepts,
        activeNodeId:     null,
      }),
    },
  ),
);
