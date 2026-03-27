// ═══════════════════════════════════════════════════════════════════════════
//  RUE+ — Design System Constants
//  Single source of truth for colors, animation timings, and API endpoints.
//  These mirror the CSS custom properties in globals.css exactly.
// ═══════════════════════════════════════════════════════════════════════════

// ─── Color Tokens ────────────────────────────────────────────────────────────

/** Electric purple — primary accent */
export const COLOR_PURPLE_CORE   = '#7C00FF' as const;
export const COLOR_PURPLE_400    = '#9933FF' as const;
export const COLOR_PURPLE_300    = '#B366FF' as const;
export const COLOR_PURPLE_200    = '#CC99FF' as const;
/** Three.js / Canvas-specific purple (slightly desaturated for 3D rendering) */
export const COLOR_PURPLE_THREE  = '#7F77DD' as const;

/** Teal — secondary accent */
export const COLOR_TEAL_CORE     = '#00B4B4' as const;
export const COLOR_TEAL_400      = '#00CCCC' as const;
export const COLOR_TEAL_300      = '#33DDDD' as const;
/** Three.js / Canvas-specific teal */
export const COLOR_TEAL_THREE    = '#1D9E75' as const;

/** Deep Navy backgrounds */
export const COLOR_NAVY_950      = '#04050F' as const;
export const COLOR_NAVY_900      = '#080C1A' as const;
export const COLOR_NAVY_800      = '#0D1225' as const;
export const COLOR_NAVY_700      = '#111930' as const;
export const COLOR_NAVY_600      = '#17213D' as const;

/** Semantic aliases */
export const COLOR_BACKGROUND    = COLOR_NAVY_900;
export const COLOR_CARD          = COLOR_NAVY_800;
export const COLOR_PRIMARY       = COLOR_PURPLE_CORE;
export const COLOR_SECONDARY     = COLOR_TEAL_CORE;
export const COLOR_BORDER        = '#212D4A' as const;
export const COLOR_MUTED_FG      = '#7A8AAA' as const;
export const COLOR_FOREGROUND    = '#F0F4FC' as const;

/** Glow RGBA values (for Three.js LineBasicMaterial / canvas ctx) */
export const GLOW_PURPLE_RGBA    = 'rgba(124, 0, 255, 0.45)' as const;
export const GLOW_TEAL_RGBA      = 'rgba(0, 180, 180, 0.40)' as const;

// ─── Animation Durations (ms) ─────────────────────────────────────────────────

export const DURATION_FAST       = 150  as const;   // hover states, micro-interactions
export const DURATION_NORMAL     = 300  as const;   // panel slides, modals
export const DURATION_SLOW       = 600  as const;   // page transitions
export const DURATION_EXTRA_SLOW = 800  as const;   // hero fade-in, background mount

/** Framer Motion-ready (seconds) */
export const FM_DURATION_FAST       = DURATION_FAST       / 1000;
export const FM_DURATION_NORMAL     = DURATION_NORMAL     / 1000;
export const FM_DURATION_SLOW       = DURATION_SLOW       / 1000;
export const FM_DURATION_EXTRA_SLOW = DURATION_EXTRA_SLOW / 1000;

/** GSAP-ready easing strings */
export const EASE_OUT_EXPO   = 'expo.out'   as const;
export const EASE_OUT_CUBIC  = 'cubic-bezier(0.33, 1, 0.68, 1)' as const;
export const EASE_IN_OUT     = 'power2.inOut' as const;

// ─── Particle System Constants ────────────────────────────────────────────────

export const PARTICLE_COUNT          = 120 as const;
export const PARTICLE_CONNECTION_DIST = 120 as const;  // units in 3D space
export const PARTICLE_MOUSE_RADIUS   = 150 as const;   // influence radius
export const PARTICLE_MOUSE_STRENGTH = 0.04 as const;  // pull strength (0–1)
export const PARTICLE_MIN_SPEED      = 0.015 as const;
export const PARTICLE_MAX_SPEED      = 0.06  as const;

// ─── API Endpoints ────────────────────────────────────────────────────────────

const BACKEND_URL =
  typeof window !== 'undefined'
    ? (process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:8000')
    : (process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:8000');

/** Next.js internal API routes */
export const API = {
  /** POST — stream a chat message through Mistral */
  CHAT:           '/api/chat',
  /** POST — trigger a LangGraph agent run */
  AGENT_RUN:      '/api/agent/run',
  /** GET  — fetch current agent graph state */
  AGENT_GRAPH:    '/api/agent/graph',
  /** GET  — health check for Next.js layer */
  HEALTH:         '/api/health',
} as const;

/** Python FastAPI backend (called via Next.js rewrites in production) */
export const BACKEND_API = {
  BASE:           BACKEND_URL,
  AGENT_RUN:      `${BACKEND_URL}/agent/run`,
  AGENT_GRAPH:    `${BACKEND_URL}/agent/graph`,
  AGENT_STREAM:   `${BACKEND_URL}/agent/stream`,
  HEALTH:         `${BACKEND_URL}/health`,
} as const;

/** Mistral model identifier */
export const MISTRAL_MODEL = 'mistral-large-latest' as const;

// ─── App Meta ────────────────────────────────────────────────────────────────

export const APP_NAME        = 'RUE+' as const;
export const APP_FULL_NAME   = 'Recursive Understanding Engine Plus' as const;
export const APP_VERSION     = '0.1.0' as const;
export const APP_DESCRIPTION =
  'An AI-powered multi-agent learning system that recursively deepens understanding.' as const;
