import { describe, expect, it } from 'vitest';
import { seriesList } from '@/config/series';
import { onAccentFor } from './useThemeEffect';

describe('onAccentFor', () => {
  it('uses dark ink on bright accents and white on dark ones', () => {
    expect(onAccentFor('#FED915')).toBe('#16171C'); // TKKG yellow
    expect(onAccentFor('#D7191F')).toBe('#FFFFFF'); // DDF red
    expect(onAccentFor('#0A2D73')).toBe('#FFFFFF'); // TKKG navy
  });

  it('keeps white text for the existing series accents', () => {
    for (const id of ['ddf', 'ddf-kids', 'hedda-hex', 'drei-ausrufezeichen']) {
      const series = seriesList.find((s) => s.id === id)!;
      expect(onAccentFor(series.accent.dark)).toBe('#FFFFFF');
      expect(onAccentFor(series.accent.light)).toBe('#FFFFFF');
    }
  });
});
