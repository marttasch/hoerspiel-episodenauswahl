import { describe, expect, it } from 'vitest';
import { loadSeriesFile } from '@/test/fixtures';
import {
  episodePath,
  episodeSlug,
  findEpisodeByNumber,
  neighbourEpisodes,
  parseEpisodeNumber,
  resolveEpisode,
} from './episodeRoutes';

const ddf = loadSeriesFile('ddf').episodes;
const kids = loadSeriesFile('ddf-kids').episodes;

describe('parseEpisodeNumber', () => {
  it('accepts positive integers only', () => {
    expect(parseEpisodeNumber('47')).toBe(47);
    expect(parseEpisodeNumber('047')).toBe(47);
    expect(parseEpisodeNumber('0')).toBeUndefined();
    expect(parseEpisodeNumber('-1')).toBeUndefined();
    expect(parseEpisodeNumber('4.5')).toBeUndefined();
    expect(parseEpisodeNumber('abc')).toBeUndefined();
    expect(parseEpisodeNumber('')).toBeUndefined();
    expect(parseEpisodeNumber(undefined)).toBeUndefined();
  });
});

describe('resolveEpisode', () => {
  it('resolves /ddf/folge/47 to ddf-047', () => {
    expect(resolveEpisode(ddf, 'ddf', { number: '47' })?.id).toBe('ddf-047');
  });

  it('resolves numbers per series', () => {
    expect(resolveEpisode(kids, 'ddf-kids', { number: '1' })?.id).toBe('ddf-kids-001');
  });

  it('resolves special slugs to ids', () => {
    expect(resolveEpisode(ddf, 'ddf', { slug: 'das-dorf-der-teufel' })?.id).toBe(
      'ddf-special-das-dorf-der-teufel',
    );
    expect(resolveEpisode(kids, 'ddf-kids', { slug: 'zombie-alarm' })?.id).toBe(
      'ddf-kids-special-zombie-alarm',
    );
  });

  it('resolves box slugs to ids', () => {
    expect(resolveEpisode(ddf, 'ddf', { slug: 'steelbook-1-folgen-1-und-2' })?.id).toBe(
      'ddf-box-steelbook-1-folgen-1-und-2',
    );
  });

  it('returns undefined for unknown episodes', () => {
    expect(resolveEpisode(ddf, 'ddf', { number: '9999' })).toBeUndefined();
    expect(resolveEpisode(ddf, 'ddf', { number: 'abc' })).toBeUndefined();
    expect(resolveEpisode(ddf, 'ddf', { slug: 'gibt-es-nicht' })).toBeUndefined();
    expect(resolveEpisode(ddf, 'ddf', { slug: 'ddf-047' })).toBeUndefined();
    expect(resolveEpisode(ddf, 'ddf', {})).toBeUndefined();
  });

  it('round-trips every episode through its path', () => {
    for (const [seriesId, episodes] of [
      ['ddf', ddf],
      ['ddf-kids', kids],
    ] as const) {
      for (const episode of episodes) {
        const path = episodePath(seriesId, episode);
        const regular = new RegExp(`^/${seriesId}/folge/(\\d+)$`).exec(path);
        const special = new RegExp(`^/${seriesId}/special/([^/]+)$`).exec(path);
        const params = regular
          ? { number: regular[1] }
          : { slug: decodeURIComponent(special?.[1] ?? '') };
        expect(resolveEpisode(episodes, seriesId, params)).toBe(episode);
      }
    }
  });

  it('builds paths for regular episodes and specials', () => {
    const e47 = findEpisodeByNumber(ddf, 47)!;
    expect(episodePath('ddf', e47)).toBe('/ddf/folge/47');
    const special = ddf.find((e) => e.id === 'ddf-special-das-dorf-der-teufel')!;
    expect(episodeSlug('ddf', special)).toBe('das-dorf-der-teufel');
    expect(episodePath('ddf', special)).toBe('/ddf/special/das-dorf-der-teufel');
  });
});

describe('neighbourEpisodes', () => {
  const real = ddf;
  const byId = (id: string) => real.find((e) => e.id === id)!;

  it('finds the regular episodes before and after', () => {
    const { previous, next } = neighbourEpisodes(real, byId('ddf-047'));
    expect(previous?.number).toBe(46);
    expect(next?.number).toBe(48);
  });

  it('skips gaps and stops at the ends', () => {
    expect(neighbourEpisodes(real, byId('ddf-081')).next?.number).toBe(83);
    expect(neighbourEpisodes(real, byId('ddf-001')).previous).toBeUndefined();
  });

  it('gives specials no neighbours', () => {
    const special = real.find((e) => e.type === 'special')!;
    expect(neighbourEpisodes(real, special)).toEqual({});
  });
});
