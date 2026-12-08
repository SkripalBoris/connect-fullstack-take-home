import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type Theme = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'transaction-theme';
const DATA_THEME_ATTRIBUTE = 'data-theme';

function getStoredTheme(): Theme {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  } catch {
    // localStorage unavailable — fall back to system preferences.
  }
  return 'system';
}

function setStoredTheme(theme: Theme): void {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // localStorage unavailable — preference won't persist across reloads.
  }
}

function resolveTheme(theme: Theme): 'light' | 'dark' {
  if (theme !== 'system') return theme;
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function applyTheme(resolved: 'light' | 'dark'): void {
  const html = document.documentElement;
  if (resolved === 'dark') {
    html.setAttribute(DATA_THEME_ATTRIBUTE, 'dark');
    html.style.colorScheme = 'dark';
  } else {
    html.removeAttribute(DATA_THEME_ATTRIBUTE);
    html.style.colorScheme = 'light';
  }
}

type ThemeContextType = {
  theme: Theme;
  setTheme: (next: Theme) => void;
  resolved: 'light' | 'dark';
};

const noop = (): void => {
  /* intentional no-op outside of a ThemeProvider */
};

const defaultContext: ThemeContextType = { theme: 'system', setTheme: noop, resolved: 'light' };
const ThemeContext = createContext<ThemeContextType | null>(null);

/**
 * Provides theme state persisted to localStorage.
 *
 * - `theme` is the user's stored choice ('light' | 'dark' | 'system'), default 'system'.
 * - `resolved` is the effective mode after applying 'system' → prefers-color-scheme.
 * - `data-theme="dark"` is set on `<html>` for dark mode (inline script in index.html
 *   applies it before React paints so there is no flash on reload).
 * - `forced-colors` and `prefers-color-scheme` media rules still apply when JavaScript
 *   is unavailable; a manual choice overrides them via the higher-specificity attribute.
 */
export function ThemeProvider({ children }: { children: ReactNode }): JSX.Element {
  const [theme, setThemeState] = useState<Theme>(getStoredTheme);
  const [resolved, setResolved] = useState<'light' | 'dark'>('light');

  const setTheme = useCallback((next: Theme): void => {
    setThemeState(next);
    setStoredTheme(next);
  }, []);

  useEffect(() => {
    applyTheme(resolveTheme(theme));
    setResolved(resolveTheme(theme));
  }, [theme]);

  useEffect(() => {
    if (theme !== 'system') return;
    const media = matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (): void => {
      const next = media.matches ? 'dark' : 'light';
      applyTheme(next);
      setResolved(next);
    };
    media.addEventListener('change', handleChange);
    return (): void => media.removeEventListener('change', handleChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resolved }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);
  return context ?? defaultContext;
}
