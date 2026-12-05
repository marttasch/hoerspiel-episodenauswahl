import type { Episode } from '@/types';

/** `/ddf/folge/47` – parse the number segment; only plain positive integers. */
export function parseEpisodeNumber(param: string | undefined): number | undefined {
  if (!param || !/^\d+$/.test(param)) return undefined;
  const n = Number(param);
  return Number.isSafeInteger(n) && n > 0 ? n : undefined;
}

/** Slug of a special/box: its id without the `<series>-special-` / `<series>-box-` prefix. */
export function episodeSlug(seriesId: string, episode: Episode): string | undefined {
  if (episode.type === 'regular') return undefined;
  const prefix = `${seriesId}-${episode.type}-`;
  return episode.id.startsWith(prefix) ? episode.id.slice(prefix.length) : undefined;
}

/** Regular episode by its number. */
export function findEpisodeByNumber(episodes: readonly Episode[], n: number): Episode | undefined {
  return episodes.find((e) => e.type === 'regular' && e.number === n);
}

/** Special or box by slug (`/ddf/special/<slug>`). */
export function findEpisodeBySlug(
  episodes: readonly Episode[],
  seriesId: string,
  slug: string | undefined,
): Episode | undefined {
  if (!slug) return undefined;
  return episodes.find((e) => e.type !== 'regular' && episodeSlug(seriesId, e) === slug);
}

/** App path of an episode page. */
export function episodePath(seriesId: string, episode: Episode): string {
  if (episode.type === 'regular' && episode.number !== null) {
    return `/${seriesId}/folge/${episode.number}`;
  }
  const slug = episodeSlug(seriesId, episode) ?? episode.id;
  return `/${seriesId}/special/${encodeURIComponent(slug)}`;
}

/** Resolve the episode of `/:series/folge/:number` or `/:series/special/:slug`. */
export function resolveEpisode(
  episodes: readonly Episode[],
  seriesId: string,
  params: { number?: string; slug?: string },
): Episode | undefined {
  if (params.number !== undefined) {
    const n = parseEpisodeNumber(params.number);
    return n === undefined ? undefined : findEpisodeByNumber(episodes, n);
  }
  return findEpisodeBySlug(episodes, seriesId, params.slug);
}

/**
 * Regular episodes next to `episode` by number (gaps like a missing Folge 82
 * are skipped). Specials and boxes have no neighbours.
 */
export function neighbourEpisodes(
  episodes: readonly Episode[],
  episode: Episode,
): { previous?: Episode; next?: Episode } {
  const n = episode.number;
  if (episode.type !== 'regular' || n === null) return {};
  const regular = episodes.filter((e) => e.type === 'regular' && e.number !== null);
  const byNumber = (a: Episode, b: Episode) => (a.number ?? 0) - (b.number ?? 0);
  return {
    previous: regular.filter((e) => (e.number ?? 0) < n).sort(byNumber).at(-1),
    next: regular.filter((e) => (e.number ?? 0) > n).sort(byNumber).at(0),
  };
}
