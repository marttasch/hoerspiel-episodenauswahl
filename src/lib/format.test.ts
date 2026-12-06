import { describe, expect, it } from 'vitest';
import { displayTitle, formatDate, labelWithYear } from './format';

describe('format', () => {
  it('formats ISO dates the German way', () => {
    expect(formatDate('1989-11-24')).toBe('24.11.1989');
    expect(formatDate(null)).toBe('');
  });

  it('labels with the year, or without it when the date is unknown', () => {
    expect(labelWithYear({ type: 'regular', number: 47, date: '1989-11-24' })).toBe('Folge 47 · 1989');
    expect(labelWithYear({ type: 'regular', number: 241, date: null })).toBe('Folge 241');
    expect(labelWithYear({ type: 'special', number: null, date: '2004-05-01' })).toBe('Special · 2004');
  });

  it('prefixes "und …" titles with an ellipsis', () => {
    expect(displayTitle('und der giftige Gockel')).toBe('… und der giftige Gockel');
    expect(displayTitle('Falsche Fußballfreunde')).toBe('Falsche Fußballfreunde');
    expect(displayTitle('Und dann')).toBe('Und dann');
  });
});
