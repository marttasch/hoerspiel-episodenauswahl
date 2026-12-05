import { describe, expect, it } from 'vitest';
import { loadSeriesFile, makeEpisode } from '@/test/fixtures';
import { pickRandomEpisode, randomCandidates } from './random';

describe('pickRandomEpisode', () => {
  const episodes = [
    makeEpisode({ id: 'ddf-special-a', type: 'special' }),
    makeEpisode({ id: 'ddf-001', number: 1 }),
    makeEpisode({ id: 'ddf-box-b', type: 'box' }),
    makeEpisode({ id: 'ddf-002', number: 2 }),
  ];

  it('only draws regular episodes', () => {
    expect(pickRandomEpisode(episodes, { random: () => 0 })?.id).toBe('ddf-001');
    expect(pickRandomEpisode(episodes, { random: () => 0.99 })?.id).toBe('ddf-002');
    for (let i = 0; i < 200; i++) {
      expect(pickRandomEpisode(episodes)?.type).toBe('regular');
    }
  });

  it('returns undefined without regular episodes', () => {
    expect(pickRandomEpisode([])).toBeUndefined();
    expect(pickRandomEpisode([episodes[0], episodes[2]])).toBeUndefined();
  });

  it('stays in range even if random() returns 1', () => {
    expect(pickRandomEpisode(episodes, { random: () => 1 })?.id).toBe('ddf-002');
  });

  it('avoids recent picks', () => {
    const many = Array.from({ length: 12 }, (_, i) =>
      makeEpisode({ id: `ddf-${String(i + 1).padStart(3, '0')}`, number: i + 1 }),
    );
    const recent = many.slice(0, 10).map((e) => e.id);
    // Only ddf-011 and ddf-012 are left.
    expect(pickRandomEpisode(many, { random: () => 0, recent })?.id).toBe('ddf-011');
    expect(pickRandomEpisode(many, { random: () => 0.99, recent })?.id).toBe('ddf-012');
    for (let i = 0; i < 200; i++) {
      expect(recent).not.toContain(pickRandomEpisode(many, { recent })?.id);
    }
  });

  it('falls back to avoiding only the last pick when all candidates are recent', () => {
    // Both regular episodes are recent; ddf-002 was the last pick.
    const recent = ['ddf-001', 'ddf-002'];
    for (let i = 0; i < 50; i++) {
      expect(pickRandomEpisode(episodes, { recent })?.id).toBe('ddf-001');
    }
  });

  it('draws the only candidate again if there is no other choice', () => {
    const single = [makeEpisode({ id: 'ddf-001', number: 1 })];
    expect(pickRandomEpisode(single, { recent: ['ddf-001'] })?.id).toBe('ddf-001');
  });

  it('ignores recent ids that are not in the data', () => {
    expect(pickRandomEpisode(episodes, { random: () => 0, recent: ['gone'] })?.id).toBe('ddf-001');
  });

  it('has the expected candidate counts for the real data', () => {
    expect(randomCandidates(loadSeriesFile('ddf').episodes)).toHaveLength(240);
    expect(randomCandidates(loadSeriesFile('ddf-kids').episodes)).toHaveLength(102);
  });
});
