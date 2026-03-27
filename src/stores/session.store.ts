// ═══════════════════════════════════════════════════════════════════════════
//  RUE+ — Session Zustand Store
//  Tracks comprehension score, quiz outcomes, and session metadata.
//  Persisted to sessionStorage; cleared on page reload.
// ═══════════════════════════════════════════════════════════════════════════

import { create }                    from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface QuizResult {
  /** Unique result id  */
  id:            string;
  /** The concept this quiz was about */
  concept:       string;
  /** The full question string */
  question:      string;
  /** Index the user selected (0–3) */
  selectedIndex: number;
  /** Index of the correct answer (0–3) */
  correctIndex:  number;
  /** Whether the user answered correctly */
  isCorrect:     boolean;
  /** ISO timestamp */
  timestamp:     string;
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface SessionState {
  /** 0–100, clamped */
  comprehensionScore: number;
  /** Ordered list of quiz outcomes */
  quizResults:        QuizResult[];
  /** ISO string set when the session starts */
  sessionStartTime:   string | null;
  /** Concept labels explored this session (deduped) */
  conceptsExplored:   string[];
}

// ─── Actions ─────────────────────────────────────────────────────────────────

export interface SessionActions {
  /** Add a concept name (deduplicates) and add +10 to score */
  addConcept: (concept: string) => void;
  /** Record a quiz result and update the score (+15 correct / −5 wrong) */
  recordQuizResult: (result: QuizResult) => void;
  /** Directly apply a score delta (clamped 0–100) */
  updateScore: (delta: number) => void;
  /** Start the session clock */
  startSession: () => void;
  /** Wipe everything back to initial state */
  resetSession: () => void;
}

type SessionStore = SessionState & SessionActions;

// ─── Initial state ────────────────────────────────────────────────────────────

const INITIAL: SessionState = {
  comprehensionScore: 0,
  quizResults:        [],
  sessionStartTime:   null,
  conceptsExplored:   [],
};

const clamp = (v: number) => Math.max(0, Math.min(100, v));

// ─── Store ────────────────────────────────────────────────────────────────────

export const useSessionStore = create<SessionStore>()(
  persist(
    (set) => ({
      ...INITIAL,

      addConcept: (concept) =>
        set((s) => {
          if (s.conceptsExplored.includes(concept)) return {};
          return {
            conceptsExplored:   [...s.conceptsExplored, concept],
            comprehensionScore: clamp(s.comprehensionScore + 10),
            // Auto-start session clock on first concept
            sessionStartTime: s.sessionStartTime ?? new Date().toISOString(),
          };
        }),

      recordQuizResult: (result) =>
        set((s) => ({
          quizResults:        [...s.quizResults, result],
          comprehensionScore: clamp(
            s.comprehensionScore + (result.isCorrect ? 15 : -5),
          ),
        })),

      updateScore: (delta) =>
        set((s) => ({ comprehensionScore: clamp(s.comprehensionScore + delta) })),

      startSession: () =>
        set((s) => ({
          sessionStartTime: s.sessionStartTime ?? new Date().toISOString(),
        })),

      resetSession: () => set(INITIAL),
    }),
    {
      name:    'rue-session-store',
      storage: createJSONStorage(() => sessionStorage),
    },
  ),
);
