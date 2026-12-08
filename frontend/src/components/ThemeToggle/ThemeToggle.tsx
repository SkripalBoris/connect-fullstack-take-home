import { useTheme } from '../../theme/ThemeContext';
import styles from './ThemeToggle.module.css';

const SUN_ICON = (
  <svg
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 16 16"
    width="16"
    height="16"
  >
    <circle cx="8" cy="8" r="2" fill="currentColor" />
    <line x1="8" y1="1" x2="8" y2="3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    <line x1="8" y1="13" x2="8" y2="15" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    <line x1="1" y1="8" x2="3" y2="8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    <line x1="13" y1="8" x2="15" y2="8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    <line x1="4.3" y1="4.3" x2="5.6" y2="5.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    <line x1="11.7" y1="11.7" x2="13" y2="13" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    <line x1="5.6" y1="11.7" x2="4.3" y2="13" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    <line x1="13" y1="4.3" x2="11.7" y2="5.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
  </svg>
);

const MOON_ICON = (
  <svg
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 16 16"
    width="16"
    height="16"
  >
    <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    <circle cx="10.5" cy="5.5" r="2.5" fill="currentColor" />
  </svg>
);

export function ThemeToggle(): JSX.Element {
  const { theme, setTheme, resolved } = useTheme();
  const isDark = theme === 'dark' || (theme === 'system' && resolved === 'dark');
  const label = theme === 'system' ? 'System' : theme.charAt(0).toUpperCase() + theme.slice(1);

  return (
    <button
      type="button"
      className={styles.toggle}
      aria-pressed={isDark}
      aria-label="Theme"
      title={`Theme: ${label}. Switches between light, dark and system.`}
      onClick={() => {
        if (theme === 'light') {
          setTheme('dark');
        } else if (theme === 'dark') {
          setTheme('system');
        } else {
          setTheme('light');
        }
      }}
    >
      <span className={styles.label}>{label}</span>
      {isDark ? MOON_ICON : SUN_ICON}
    </button>
  );
}
