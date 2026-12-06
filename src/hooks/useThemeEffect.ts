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
/** Text colour on an accent background: dark ink on bright accents (TKKG yellow), else white. */
export function onAccentFor(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  // Contrast with white vs. with the dark ink (#16171C, luminance ≈ 0.008).
  return (1.05 / (luminance + 0.05) >= (luminance + 0.05) / 0.058) ? '#FFFFFF' : '#16171C';
}

export function useThemeEffect(seriesId: string | null | undefined) {
  const resolved = useResolvedTheme();
  const series = getSeries(seriesId) ?? seriesList[0];
  const accent = series.accent[resolved];

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', resolved === 'dark');
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--on-accent', onAccentFor(accent));
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.append(meta);
    }
    meta.content = themeBackground[resolved];
  }, [resolved, accent]);
}
