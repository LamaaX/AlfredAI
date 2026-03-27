import { create } from 'zustand';
import { persist, devtools } from 'zustand/middleware';
import type { SidebarSection, Notification } from '@/types';
import { v4 as uuidv4 } from 'uuid';

// ─── State shape ──────────────────────────────────────────────────────────────

interface UIState {
  // ── Layout ─────────────────────────────────────────────────────────────────
  sidebarOpen:        boolean;
  sidebarCollapsed:   boolean;
  activeSection:      SidebarSection;

  // ── Modals / panels ────────────────────────────────────────────────────────
  settingsPanelOpen:  boolean;
  agentDetailId:      string | null;   // which agent card is expanded
  commandPaletteOpen: boolean;

  // ── Notifications ──────────────────────────────────────────────────────────
  notifications:      Notification[];
  unreadCount:        () => number;

  // ── Actions ────────────────────────────────────────────────────────────────
  setSidebarOpen:        (v: boolean) => void;
  toggleSidebar:         () => void;
  setSidebarCollapsed:   (v: boolean) => void;
  toggleSidebarCollapse: () => void;
  setActiveSection:      (s: SidebarSection) => void;
  setSettingsPanel:      (v: boolean) => void;
  setAgentDetail:        (id: string | null) => void;
  setCommandPalette:     (v: boolean) => void;

  addNotification:       (n: Omit<Notification, 'id' | 'createdAt' | 'read'>) => void;
  markAllRead:           () => void;
  dismissNotification:   (id: string) => void;
  clearNotifications:    () => void;
}

// ─── Store ─────────────────────────────────────────────────────────────────────

export const useUIStore = create<UIState>()(
  devtools(
    persist(
      (set, get) => ({
        sidebarOpen:        true,
        sidebarCollapsed:   false,
        activeSection:      'dashboard',
        settingsPanelOpen:  false,
        agentDetailId:      null,
        commandPaletteOpen: false,
        notifications:      [],

        // ── Computed ──────────────────────────────────────────────────────────
        unreadCount: () =>
          get().notifications.filter((n) => !n.read).length,

        // ── Layout ────────────────────────────────────────────────────────────
        setSidebarOpen:      (v) => set({ sidebarOpen: v }),
        toggleSidebar:       ()  => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
        setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
        toggleSidebarCollapse: () =>
          set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
        setActiveSection: (activeSection) => set({ activeSection }),

        // ── Panels ────────────────────────────────────────────────────────────
        setSettingsPanel:  (v) => set({ settingsPanelOpen: v }),
        setAgentDetail:    (id) => set({ agentDetailId: id }),
        setCommandPalette: (v) => set({ commandPaletteOpen: v }),

        // ── Notifications ──────────────────────────────────────────────────────
        addNotification: (n) =>
          set((s) => ({
            notifications: [
              {
                ...n,
                id:        uuidv4(),
                createdAt: new Date(),
                read:      false,
              },
              ...s.notifications,
            ].slice(0, 50),   // cap at 50
          })),

        markAllRead: () =>
          set((s) => ({
            notifications: s.notifications.map((n) => ({ ...n, read: true })),
          })),

        dismissNotification: (id) =>
          set((s) => ({
            notifications: s.notifications.filter((n) => n.id !== id),
          })),

        clearNotifications: () => set({ notifications: [] }),
      }),
      {
        name: 'rue-ui-store',
        version: 1,
        // Only persist stable layout preferences; modal/panel open-states reset on load
        partialize: (s) => ({
          sidebarCollapsed: s.sidebarCollapsed,
          activeSection:    s.activeSection,
        }),
      },
    ),
    { name: 'UIStore' },
  ),
);
