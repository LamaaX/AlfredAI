import { create } from 'zustand';
import { persist, devtools } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import type { ChatMessage, ChatSession } from '@/types';

// ─── State shape ──────────────────────────────────────────────────────────────

interface ChatState {
  sessions:         ChatSession[];
  activeSessionId:  string | null;
  isStreaming:      boolean;
  pendingMessage:   string;

  // ── Computed helpers ───────────────────────────────────────────────────────
  activeSession:  () => ChatSession | null;
  activeMessages: () => ChatMessage[];

  // ── Actions ────────────────────────────────────────────────────────────────
  createSession:         () => string;               // returns new session id
  selectSession:         (id: string) => void;
  deleteSession:         (id: string) => void;
  addMessage:            (msg: Omit<ChatMessage, 'id' | 'createdAt'>) => string;
  updateMessageContent:  (id: string, content: string) => void;
  finaliseStreaming:     (id: string) => void;
  setStreaming:          (v: boolean) => void;
  setPendingMessage:     (v: string) => void;
  clearSession:          (id: string) => void;
}

// ─── Store ─────────────────────────────────────────────────────────────────────

export const useChatStore = create<ChatState>()(
  devtools(
    persist(
      (set, get) => ({
        sessions:        [],
        activeSessionId: null,
        isStreaming:     false,
        pendingMessage:  '',

        // ── Computed ─────────────────────────────────────────────────────────
        activeSession: () =>
          get().sessions.find((s) => s.id === get().activeSessionId) ?? null,

        activeMessages: () =>
          get().activeSession()?.messages ?? [],

        // ── Actions ──────────────────────────────────────────────────────────
        createSession: () => {
          const id = uuidv4();
          const now = new Date();
          const session: ChatSession = {
            id,
            title:    'New Conversation',
            messages: [],
            createdAt: now,
            updatedAt: now,
          };
          set((s) => ({
            sessions:        [session, ...s.sessions],
            activeSessionId: id,
          }));
          return id;
        },

        selectSession: (id) => set({ activeSessionId: id }),

        deleteSession: (id) =>
          set((s) => {
            const sessions = s.sessions.filter((x) => x.id !== id);
            const activeSessionId =
              s.activeSessionId === id
                ? (sessions[0]?.id ?? null)
                : s.activeSessionId;
            return { sessions, activeSessionId };
          }),

        addMessage: (msg) => {
          const id  = uuidv4();
          const now = new Date();
          const message: ChatMessage = { ...msg, id, createdAt: now };

          set((s) => {
            const sessions = s.sessions.map((session) => {
              if (session.id !== s.activeSessionId) return session;

              // Auto-title the session after the first user message
              const title =
                session.messages.length === 0 && msg.role === 'user'
                  ? msg.content.slice(0, 48) + (msg.content.length > 48 ? '…' : '')
                  : session.title;

              return {
                ...session,
                title,
                messages:  [...session.messages, message],
                updatedAt: now,
              };
            });
            return { sessions };
          });

          return id;
        },

        updateMessageContent: (id, content) =>
          set((s) => ({
            sessions: s.sessions.map((session) => ({
              ...session,
              messages: session.messages.map((m) =>
                m.id === id ? { ...m, content } : m,
              ),
            })),
          })),

        finaliseStreaming: (id) =>
          set((s) => ({
            isStreaming: false,
            sessions: s.sessions.map((session) => ({
              ...session,
              messages: session.messages.map((m) =>
                m.id === id ? { ...m, streaming: false } : m,
              ),
            })),
          })),

        setStreaming:     (v) => set({ isStreaming: v }),
        setPendingMessage: (v) => set({ pendingMessage: v }),

        clearSession: (id) =>
          set((s) => ({
            sessions: s.sessions.map((session) =>
              session.id === id
                ? { ...session, messages: [], updatedAt: new Date() }
                : session,
            ),
          })),
      }),
      {
        name:    'rue-chat-store',
        version: 1,
        // Only persist the sessions list; transient UI state is excluded
        partialize: (s) => ({
          sessions:        s.sessions,
          activeSessionId: s.activeSessionId,
        }),
      },
    ),
    { name: 'ChatStore' },
  ),
);
