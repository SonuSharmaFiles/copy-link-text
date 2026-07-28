import { useEffect } from 'react';
import type { ThemeMode } from '@/types';

/**
 * Apply the `dark` class to <html> from the theme setting + system preference,
 * and toggle the `hc` (high-contrast) class. Safe to call in every surface.
 */
export function useTheme(theme: ThemeMode, highContrast = false): void {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    if (theme === 'system') {
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
    return undefined;
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('hc', highContrast);
  }, [highContrast]);
}
