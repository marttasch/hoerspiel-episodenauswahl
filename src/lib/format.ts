import type { Episode } from '@/types';

/** `1989-11-24` → `24.11.1989` (no Date parsing, so no time-zone shifts); unknown → ''. */
export function formatDate(isoDate: string | null): string {
  if (!isoDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  return match ? `${match[3]}.${match[2]}.${match[1]}` : isoDate;
}

/**
 * Titles of the "… und der/die/das" kind are stored without the leading
 * ellipsis (`und der giftige Gockel`); show them as `… und der giftige Gockel`.
 */
export function displayTitle(title: string): string {
  return /^und\s/.test(title) ? `… ${title}` : title;
}

const typeLabel = { special: 'Special', box: 'Box' } as const;

/** List label `Folge 47 · 1989`; just `Folge 47` when the date is unknown. */
export function labelWithYear(episode: Pick<Episode, 'type' | 'number' | 'date'>): string {
  return episode.date ? `${episodeLabel(episode)} · ${episode.date.slice(0, 4)}` : episodeLabel(episode);
}

/** Short label of an episode: `Folge 47`, `Special` or `Box`. */
export function episodeLabel(episode: Pick<Episode, 'type' | 'number'>): string {
  return episode.type === 'regular' ? `Folge ${episode.number}` : typeLabel[episode.type];
}
