// ═══════════════════════════════════════════════════════════════════════════
//  RUE+ — Shared TypeScript Types
// ═══════════════════════════════════════════════════════════════════════════

// ─── Chat ─────────────────────────────────────────────────────────────────────

export type MessageRole = 'user' | 'assistant' | 'system' | 'tool';

export interface ChatMessage {
  id:        string;
  role:      MessageRole;
  content:   string;
  createdAt: Date;
  /** True while an assistant message is still streaming */
  streaming?: boolean;
  /** Optional metadata from the agent layer */
  meta?: {
    agentId?:  string;
    nodeId?:   string;
    duration?: number;   // ms
    model?:    string;
    tokens?:   number;
  };
}

export interface ChatSession {
  id:        string;
  title:     string;
  messages:  ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

// ─── Agents ───────────────────────────────────────────────────────────────────

export type AgentStatus = 'idle' | 'running' | 'success' | 'error' | 'waiting';

export type AgentRole =
  | 'planner'
  | 'researcher'
  | 'critic'
  | 'synthesizer'
  | 'orchestrator';

export interface Agent {
  id:          string;
  name:        string;
  role:        AgentRole;
  status:      AgentStatus;
  description: string;
  /** ISO timestamp of last activity */
  lastActive?: string;
  /** Current task description */
  currentTask?: string;
  /** Cumulative token usage */
  tokenUsage?:  number;
  /** Number of completed runs */
  runCount?:    number;
}

export interface AgentRun {
  id:        string;
  sessionId: string;
  prompt:    string;
  status:    AgentStatus;
  agents:    Agent[];
  startedAt: Date;
  endedAt?:  Date;
  result?:   string;
  error?:    string;
}

// ─── Graph (React Flow) ───────────────────────────────────────────────────────

export type NodeType = 'agent' | 'decision' | 'input' | 'output' | 'tool';

export interface GraphNodeData {
  label:       string;
  agentId?:    string;
  role?:       AgentRole;
  status?:     AgentStatus;
  description?: string;
}

export interface GraphEdgeData {
  label?:    string;
  animated?: boolean;
  active?:   boolean;
}

export interface GraphState {
  nodes: import('reactflow').Node<GraphNodeData, NodeType>[];
  edges: import('reactflow').Edge<GraphEdgeData>[];
  runId?: string;
}

// ─── UI ───────────────────────────────────────────────────────────────────────

export type SidebarSection = 'dashboard' | 'chat' | 'graph' | 'agents' | 'settings';

export interface Notification {
  id:        string;
  type:      'info' | 'success' | 'warning' | 'error';
  title:     string;
  message?:  string;
  createdAt: Date;
  read:      boolean;
}

// ─── API Request / Response shapes ───────────────────────────────────────────

export interface ChatRequestBody {
  messages:  Pick<ChatMessage, 'role' | 'content'>[];
  sessionId: string;
  stream?:   boolean;
}

export interface AgentRunRequestBody {
  prompt:    string;
  sessionId: string;
  agentIds?: string[];
}

export interface AgentRunResponse {
  runId:   string;
  status:  AgentStatus;
  result?: string;
  graph?:  GraphState;
}

export interface ApiError {
  message: string;
  code?:   string;
  status?: number;
}
