import { describe, expect, it } from 'vitest';
import { seriesList } from '@/config/series';
import { onAccentFor } from './useThemeEffect';

describe('onAccentFor', () => {
  it('uses dark ink on bright accents and white on dark ones', () => {
    expect(onAccentFor('#FED915')).toBe('#16171C'); // TKKG yellow
    expect(onAccentFor('#D7191F')).toBe('#FFFFFF'); // DDF red
    expect(onAccentFor('#0A2D73')).toBe('#FFFFFF'); // TKKG navy
    expect(onAccentFor('#9D6FD6')).toBe('#16171C'); // Die drei !!! light purple (dark mode)
    expect(onAccentFor('#582885')).toBe('#FFFFFF'); // Die drei !!! purple (light mode)
    expect(onAccentFor('#35B5A8')).toBe('#16171C'); // Fünf Freunde teal (dark mode)
    expect(onAccentFor('#1F6F68')).toBe('#FFFFFF'); // Fünf Freunde sea teal (light mode)
    expect(onAccentFor('#E8820C')).toBe('#16171C'); // Wickie amber (dark mode)
    expect(onAccentFor('#A35400')).toBe('#FFFFFF'); // Wickie burnt amber (light mode)
    expect(onAccentFor('#B05CD6')).toBe('#16171C'); // Hedda Hex lila (dark mode)
    expect(onAccentFor('#7B2E9E')).toBe('#FFFFFF'); // Hedda Hex lila (light mode)
    expect(onAccentFor('#3E9B4F')).toBe('#16171C'); // Asterix forest green (dark mode)
    expect(onAccentFor('#2E6B3E')).toBe('#FFFFFF'); // Asterix forest green (light mode)
  });

  it('keeps white text for the existing series accents', () => {
    for (const id of ['ddf', 'ddf-kids']) {
      const series = seriesList.find((s) => s.id === id)!;
      expect(onAccentFor(series.accent.dark)).toBe('#FFFFFF');
      expect(onAccentFor(series.accent.light)).toBe('#FFFFFF');
    }
  });
});
