import { useEffect } from 'react';
import { getSeries, seriesList } from '@/config/series';
import { useResolvedTheme } from './useResolvedTheme';

/** Background colours, used for `<meta name="theme-color">`. */
export const themeBackground = { dark: '#0E0F14', light: '#F7F6F3' } as const;

/**
 * Apply the resolved theme to the document: `dark` class on <html>,
 * theme-color meta tag, and the series accent as `--accent`.
 * Without a series (first visit) the first registered series' accent is used.
 */
export function useThemeEffect(seriesId: string | null | undefined) {
  const resolved = useResolvedTheme();
  const series = getSeries(seriesId) ?? seriesList[0];
  const accent = series.accent[resolved];

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', resolved === 'dark');
    root.style.setProperty('--accent', accent);
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.append(meta);
    }
    meta.content = themeBackground[resolved];
  }, [resolved, accent]);
}
