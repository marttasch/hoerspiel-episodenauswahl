import { useSyncExternalStore } from 'react';
import { useAppStore } from '@/store/useAppStore';

export type ResolvedTheme = 'light' | 'dark';

const query = '(prefers-color-scheme: dark)';

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(query);
  mql.addEventListener('change', onChange);
  return () => mql.removeEventListener('change', onChange);
}

const getSystemDark = () => window.matchMedia(query).matches;

/** `true` while the OS prefers a dark colour scheme (updates live). */
export function useSystemPrefersDark(): boolean {
  return useSyncExternalStore(subscribe, getSystemDark, () => true);
}

/** The theme actually shown: the manual choice, or the system preference. */
export function useResolvedTheme(): ResolvedTheme {
  const theme = useAppStore((s) => s.theme);
  const systemDark = useSystemPrefersDark();
  if (theme === 'system') return systemDark ? 'dark' : 'light';
  return theme;
}
