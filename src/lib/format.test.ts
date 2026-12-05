import { describe, expect, it } from 'vitest';
import { displayTitle, formatDate } from './format';

describe('format', () => {
  it('formats ISO dates the German way', () => {
    expect(formatDate('1989-11-24')).toBe('24.11.1989');
  });

  it('prefixes "und …" titles with an ellipsis', () => {
    expect(displayTitle('und der giftige Gockel')).toBe('… und der giftige Gockel');
    expect(displayTitle('Falsche Fußballfreunde')).toBe('Falsche Fußballfreunde');
    expect(displayTitle('Und dann')).toBe('Und dann');
  });
});
