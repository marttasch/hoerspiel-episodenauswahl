import { describe, expect, it } from 'vitest';
import { loadSeriesFile, makeEpisode } from '@/test/fixtures';
import {
  matchesQuery,
  normalize,
  parseSortOrder,
  parseTypeFilter,
  queryTokens,
  searchEpisodes,
  sortEpisodes,
} from './search';

const gockel = makeEpisode({ id: 'ddf-047', number: 47, title: 'und der giftige Gockel', date: '1990-03-01' });
const loewe = makeEpisode({ id: 'ddf-015', number: 15, title: 'und der rasende Löwe', date: '1981-05-01' });
const special = makeEpisode({
  id: 'ddf-special-weihnacht',
  type: 'special',
  title: 'Weihnachts-Special',
  date: '1990-03-01',
});
const box = makeEpisode({ id: 'ddf-box-steel', type: 'box', title: 'Steelbook', date: '2020-01-01' });
const episodes = [gockel, loewe, special, box];

const ids = (list: { id: string }[]) => list.map((e) => e.id);

describe('normalize / queryTokens', () => {
  it('ignores case, accents and ß', () => {
    expect(normalize('Löwe STRAßE Café')).toBe('lowe strasse cafe');
  });

  it('splits words and drops filler words and punctuation', () => {
    expect(queryTokens('  Folge 47 ')).toEqual(['47']);
    expect(queryTokens('Nr. 47')).toEqual(['47']);
    expect(queryTokens('„Gockel“, 1990')).toEqual(['gockel', '1990']);
    expect(queryTokens('   ')).toEqual([]);
  });
});

describe('matchesQuery', () => {
  it('matches the number exactly, also with leading zeros', () => {
    expect(matchesQuery(gockel, ['47'])).toBe(true);
    expect(matchesQuery(gockel, ['047'])).toBe(true);
    expect(matchesQuery(gockel, ['4'])).toBe(false);
  });

  it('matches the year', () => {
    expect(matchesQuery(gockel, ['1990'])).toBe(true);
    expect(matchesQuery(gockel, ['1989'])).toBe(false);
  });

  it('matches parts of the title without accents', () => {
    expect(matchesQuery(loewe, ['lowe'])).toBe(true);
    expect(matchesQuery(loewe, ['rasen'])).toBe(true);
  });

  it('needs every word to match', () => {
    expect(matchesQuery(gockel, ['gockel', '1990'])).toBe(true);
    expect(matchesQuery(gockel, ['gockel', '1981'])).toBe(false);
  });
});

describe('sortEpisodes', () => {
  it('sorts by date, newest or oldest first', () => {
    expect(ids(sortEpisodes(episodes, 'neu'))).toEqual(['ddf-box-steel', 'ddf-special-weihnacht', 'ddf-047', 'ddf-015']);
    expect(ids(sortEpisodes(episodes, 'alt'))).toEqual(['ddf-015', 'ddf-047', 'ddf-special-weihnacht', 'ddf-box-steel']);
  });

  it('does not change the input', () => {
    const input = [...episodes];
    sortEpisodes(input, 'alt');
    expect(input).toEqual(episodes);
  });
});

describe('searchEpisodes', () => {
  it('filters by type', () => {
    expect(ids(searchEpisodes(episodes, { type: 'folgen' }))).toEqual(['ddf-047', 'ddf-015']);
    expect(ids(searchEpisodes(episodes, { type: 'specials' }))).toEqual(['ddf-box-steel', 'ddf-special-weihnacht']);
    expect(searchEpisodes(episodes)).toHaveLength(4);
  });

  it('combines type, query and sort', () => {
    expect(ids(searchEpisodes(episodes, { query: '1990', type: 'alle', sort: 'alt' }))).toEqual([
      'ddf-047',
      'ddf-special-weihnacht',
    ]);
  });

  it('sorts episodes without a date as newest and skips them in the year search', () => {
    const undated = makeEpisode({ id: 'ddf-241', number: 241, title: 'Neu', date: null });
    expect(ids(searchEpisodes([gockel, undated, loewe], { sort: 'neu' }))).toEqual(['ddf-241', 'ddf-047', 'ddf-015']);
    expect(ids(searchEpisodes([gockel, undated], { query: '1990' }))).toEqual(['ddf-047']);
  });

  it('finds episodes in the real data', () => {
    const real = loadSeriesFile('ddf').episodes;
    expect(ids(searchEpisodes(real, { query: 'Folge 47' }))).toContain('ddf-047');
    expect(searchEpisodes(real, { query: 'super-papagei', type: 'folgen' }).map((e) => e.number)).toEqual([1]);
    const newest = searchEpisodes(real, { type: 'folgen' });
    expect(newest[0].date! >= newest[newest.length - 1].date!).toBe(true);
  });
});

describe('URL values', () => {
  it('falls back to defaults for unknown values', () => {
    expect(parseTypeFilter('specials')).toBe('specials');
    expect(parseTypeFilter('x')).toBe('alle');
    expect(parseTypeFilter(null)).toBe('alle');
    expect(parseSortOrder('alt')).toBe('alt');
    expect(parseSortOrder(null)).toBe('neu');
  });
});
