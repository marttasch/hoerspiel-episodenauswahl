import type { Episode } from '@/types';

/** Type filter of the Suchen page: everything, regular episodes, or specials + boxes. */
export type TypeFilter = 'alle' | 'folgen' | 'specials';

/** `neu` = newest first (default), `alt` = oldest first. */
export type SortOrder = 'neu' | 'alt';

export interface SearchOptions {
  query?: string;
  type?: TypeFilter;
  sort?: SortOrder;
}

/** Lower case, accents removed, `ß` → `ss`, so "lowe" finds "Löwe" and "strasse" finds "Straße". */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/ß/g, 'ss');
}

/** Words that may precede a number ("Folge 47", "Nr. 47") and match nothing on their own. */
const fillerWords = new Set(['folge', 'nr', 'nr.', 'nummer']);

/** Search words of a query; empty for a blank query. */
export function queryTokens(query: string): string[] {
  return normalize(query)
    .split(/\s+/)
    .map((t) => t.replace(/^[#…."'„“]+|[.,"'“”!?]+$/g, ''))
    .filter((t) => t.length > 0 && !fillerWords.has(t));
}

/**
 * One search word matches an episode when it is
 * - its number (`47` → Folge 47, leading zeros allowed),
 * - its year (`1989`),
 * - or part of its title.
 */
function tokenMatches(episode: Episode, normalizedTitle: string, token: string): boolean {
  if (/^\d+$/.test(token)) {
    if (episode.number !== null && Number(token) === episode.number) return true;
    if (token.length === 4 && episode.date?.startsWith(token)) return true;
  }
  return normalizedTitle.includes(token);
}

/** Every search word has to match (`gockel 1989`, `47`, `totenkopf`). */
export function matchesQuery(episode: Episode, tokens: readonly string[]): boolean {
  if (tokens.length === 0) return true;
  const title = normalize(episode.title);
  return tokens.every((token) => tokenMatches(episode, title, token));
}

export function matchesType(episode: Episode, type: TypeFilter): boolean {
  if (type === 'folgen') return episode.type === 'regular';
  if (type === 'specials') return episode.type !== 'regular';
  return true;
}

/** Sort key of the date: unknown dates count as newest (usually not yet on any platform). */
const dateKey = (episode: Episode) => episode.date ?? '9999';

/** Oldest first: by date, then number, then title. */
function compareOldestFirst(a: Episode, b: Episode): number {
  return (
    dateKey(a).localeCompare(dateKey(b)) ||
    (a.number ?? Infinity) - (b.number ?? Infinity) ||
    a.title.localeCompare(b.title, 'de')
  );
}

export function sortEpisodes(episodes: readonly Episode[], sort: SortOrder): Episode[] {
  const sorted = [...episodes].sort(compareOldestFirst);
  return sort === 'neu' ? sorted.reverse() : sorted;
}

/** Filter by type and query, then sort. Returns a new array. */
export function searchEpisodes(
  episodes: readonly Episode[],
  { query = '', type = 'alle', sort = 'neu' }: SearchOptions = {},
): Episode[] {
  const tokens = queryTokens(query);
  const hits = episodes.filter((e) => matchesType(e, type) && matchesQuery(e, tokens));
  return sortEpisodes(hits, sort);
}

/** Read the type filter from a URL value (`?typ=`), defaulting to `alle`. */
export function parseTypeFilter(value: string | null): TypeFilter {
  return value === 'folgen' || value === 'specials' ? value : 'alle';
}

/** Read the sort order from a URL value (`?sort=`), defaulting to `neu`. */
export function parseSortOrder(value: string | null): SortOrder {
  return value === 'alt' ? 'alt' : 'neu';
}
