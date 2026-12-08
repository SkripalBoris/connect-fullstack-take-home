import { render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider, useTheme } from '../../theme/ThemeContext';
import { ThemeToggle } from './ThemeToggle';

function renderWithThemeProvider(ui: JSX.Element) {
  return render(
    <ThemeProvider>
      {ui}
    </ThemeProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.style.colorScheme = '';
  vi.restoreAllMocks();
});

afterEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.style.colorScheme = '';
});

describe('ThemeToggle', () => {
  it('renders a theme toggle with an accessible name and pressed state', () => {
    render(<ThemeToggle />);

    const toggle = screen.getByRole('button', { name: 'Theme' });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(toggle).toHaveTextContent('System');
  });

  it('cycles light → dark → system and sets data-theme on <html>', async () => {
    const user = userEvent.setup();
    localStorage.setItem('transaction-theme', 'light');

    renderWithThemeProvider(<ThemeToggle />);

    expect(document.documentElement.dataset.theme).toBeUndefined();

    const toggle = screen.getByRole('button', { name: 'Theme' });
    await user.click(toggle);

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(toggle).toHaveTextContent('Dark');

    await user.click(toggle);

    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(toggle).toHaveTextContent('System');

    await user.click(toggle);

    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(toggle).toHaveTextContent('Light');
  });

  it('persists the chosen theme to localStorage and restores it on mount', async () => {
    const user = userEvent.setup();
    localStorage.setItem('transaction-theme', 'light');

    const { unmount } = renderWithThemeProvider(<ThemeToggle />);

    const toggle = screen.getByRole('button', { name: 'Theme' });
    await user.click(toggle);

    expect(localStorage.getItem('transaction-theme')).toBe('dark');

    unmount();
    renderWithThemeProvider(<ThemeToggle />);

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('button', { name: 'Theme' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('honours a stored system preference by following prefers-color-scheme', () => {
    localStorage.setItem('transaction-theme', 'system');

    renderWithThemeProvider(<ThemeToggle />);

    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(screen.getByRole('button', { name: 'Theme' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('can be activated with the keyboard', async () => {
    const user = userEvent.setup();
    localStorage.setItem('transaction-theme', 'light');

    renderWithThemeProvider(<ThemeToggle />);

    const toggle = screen.getByRole('button', { name: 'Theme' });
    await user.tab();
    expect(document.activeElement).toBe(toggle);

    await user.keyboard('{Enter}');

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
  });

  it('exposes a safe default context outside of a provider without crashing', () => {
    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe('system');
    expect(result.current.resolved).toBe('light');
    expect(() => result.current.setTheme('dark')).not.toThrow();
  });
});
