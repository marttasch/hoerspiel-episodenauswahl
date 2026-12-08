import { describe, expect, it } from 'vitest';
import { makeEpisode } from '@/test/fixtures';
import { collageEpisodes, seriesCountLabel } from './collage';

const regular = (n: number) => makeEpisode({ id: `x-${n}`, number: n });
const special = (slug: string) => makeEpisode({ id: `x-special-${slug}`, type: 'special' });

describe('collageEpisodes', () => {
  it('spreads regular episodes evenly, newest first, skipping specials', () => {
    const episodes = [special('a'), ...Array.from({ length: 9 }, (_, i) => regular(i + 1))];
    expect(collageEpisodes(episodes, 3).map((e) => e.number)).toEqual([9, 5, 1]);
  });

  it('cycles covers through all slots when there are fewer than asked for', () => {
    expect(collageEpisodes([regular(2), regular(1), special('a')], 5).map((e) => e.number)).toEqual([
      2, 1, 2, 1, 2,
    ]);
  });

  it('returns nothing without regular episodes', () => {
    expect(collageEpisodes([special('a')], 5)).toEqual([]);
  });
});

describe('seriesCountLabel', () => {
  it('counts episodes and specials', () => {
    expect(seriesCountLabel([regular(1), regular(2), special('a')])).toBe('2 Folgen · 1 Special');
  });

  it('omits specials when there are none', () => {
    expect(seriesCountLabel([regular(1)])).toBe('1 Folge');
  });
});
