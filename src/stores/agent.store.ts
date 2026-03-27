import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import type { Agent, AgentRun, AgentStatus, GraphState } from '@/types';

// ─── Default agent roster ─────────────────────────────────────────────────────

const DEFAULT_AGENTS: Agent[] = [
  {
    id:          'agent-planner',
    name:        'Planner',
    role:        'planner',
    status:      'idle',
    description: 'Decomposes the user goal into an ordered task graph.',
    runCount:    0,
  },
  {
    id:          'agent-researcher',
    name:        'Researcher',
    role:        'researcher',
    status:      'idle',
    description: 'Retrieves, synthesises, and validates information.',
    runCount:    0,
  },
  {
    id:          'agent-critic',
    name:        'Critic',
    role:        'critic',
    status:      'idle',
    description: 'Evaluates reasoning quality and flags logical gaps.',
    runCount:    0,
  },
  {
    id:          'agent-synthesizer',
    name:        'Synthesizer',
    role:        'synthesizer',
    status:      'idle',
    description: 'Merges agent outputs into a coherent final answer.',
    runCount:    0,
  },
];

// ─── State shape ──────────────────────────────────────────────────────────────

interface AgentState {
  agents:     Agent[];
  activeRun:  AgentRun | null;
  history:    AgentRun[];
  graphState: GraphState | null;
  isRunning:  boolean;

  // ── Actions ────────────────────────────────────────────────────────────────
  startRun:          (prompt: string, sessionId: string) => string;
  updateAgentStatus: (agentId: string, status: AgentStatus, task?: string) => void;
  completeRun:       (result: string, graph?: GraphState) => void;
  failRun:           (error: string) => void;
  setGraphState:     (graph: GraphState) => void;
  resetAgents:       () => void;
  clearHistory:      () => void;
}

// ─── Store ─────────────────────────────────────────────────────────────────────

export const useAgentStore = create<AgentState>()(
  devtools(
    (set, get) => ({
      agents:     DEFAULT_AGENTS,
      activeRun:  null,
      history:    [],
      graphState: null,
      isRunning:  false,

      startRun: (prompt, sessionId) => {
        const runId = uuidv4();
        const run: AgentRun = {
          id:        runId,
          sessionId,
          prompt,
          status:    'running',
          agents:    get().agents.map((a) => ({ ...a })),
          startedAt: new Date(),
        };
        set({
          activeRun: run,
          isRunning: true,
          agents:    DEFAULT_AGENTS.map((a) => ({ ...a, status: 'waiting' })),
        });
        return runId;
      },

      updateAgentStatus: (agentId, status, task) =>
        set((s) => ({
          agents: s.agents.map((a) =>
            a.id === agentId
              ? {
                  ...a,
                  status,
                  currentTask: task ?? a.currentTask,
                  lastActive:  new Date().toISOString(),
                  runCount:    status === 'success' ? (a.runCount ?? 0) + 1 : a.runCount,
                }
              : a,
          ),
        })),

      completeRun: (result, graph) =>
        set((s) => {
          if (!s.activeRun) return s;
          const completed: AgentRun = {
            ...s.activeRun,
            status:  'success',
            result,
            endedAt: new Date(),
          };
          return {
            activeRun:  null,
            isRunning:  false,
            graphState: graph ?? s.graphState,
            history:    [completed, ...s.history],
            agents:     s.agents.map((a) => ({ ...a, status: 'idle', currentTask: undefined })),
          };
        }),

      failRun: (error) =>
        set((s) => {
          if (!s.activeRun) return s;
          const failed: AgentRun = {
            ...s.activeRun,
            status:  'error',
            error,
            endedAt: new Date(),
          };
          return {
            activeRun: null,
            isRunning: false,
            history:   [failed, ...s.history],
            agents:    s.agents.map((a) => ({ ...a, status: 'idle', currentTask: undefined })),
          };
        }),

      setGraphState: (graph) => set({ graphState: graph }),

      resetAgents: () =>
        set({ agents: DEFAULT_AGENTS.map((a) => ({ ...a, status: 'idle' })) }),

      clearHistory: () => set({ history: [] }),
    }),
    { name: 'AgentStore' },
  ),
);
