'use client';

import * as React from 'react';

// ─── Types ──────────────────────────────────────────────────────────────────
type Theme = 'dark';

interface ThemeProviderProps {
  children: React.ReactNode;
  /** Default theme — always 'dark' for RUE+. */
  defaultTheme?: Theme;
  /** Attribute applied to <html> element. */
  attribute?: 'class' | 'data-theme';
  /** Storage key (kept for API compatibility). */
  storageKey?: string;
}

interface ThemeProviderState {
  theme: Theme;
}

// ─── Context ─────────────────────────────────────────────────────────────────
const ThemeProviderContext = React.createContext<ThemeProviderState>({
  theme: 'dark',
});

// ─── Provider ────────────────────────────────────────────────────────────────
/**
 * ThemeProvider — dark-only for RUE+.
 * Applies the "dark" class to <html> so Tailwind's `darkMode: ['class']`
 * activates all CSS custom properties defined in globals.css.
 *
 * No toggle logic; the app is dark-first by design.
 */
export function ThemeProvider({
  children,
  defaultTheme = 'dark',
  attribute = 'class',
  storageKey = 'rue-ui-theme',
}: ThemeProviderProps) {
  // Apply dark class to <html> on every mount / hydration
  React.useEffect(() => {
    const root = window.document.documentElement;

    // Clear any legacy stored theme and force dark
    try {
      localStorage.setItem(storageKey, defaultTheme);
    } catch {
      // localStorage not available (SSR / private browsing) — silently ignore
    }

    if (attribute === 'class') {
      root.classList.remove('light');
      root.classList.add('dark');
    } else {
      root.setAttribute('data-theme', defaultTheme);
    }
  }, [defaultTheme, attribute, storageKey]);

  return (
    <ThemeProviderContext.Provider value={{ theme: defaultTheme }}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

// ─── Hook ────────────────────────────────────────────────────────────────────
/**
 * `useTheme` — returns the active theme string.
 * Must be called inside a `<ThemeProvider>`.
 */
export function useTheme(): ThemeProviderState {
  const context = React.useContext(ThemeProviderContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
