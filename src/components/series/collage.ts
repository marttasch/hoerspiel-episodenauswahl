import type { Episode } from '@/types';

/**
 * Covers for a series card's collage: `count` regular episodes spread evenly
 * across the numbering, newest first. Stable for the same data.
 */
export function collageEpisodes(episodes: readonly Episode[], count: number): Episode[] {
  const regular = episodes
    .filter((e) => e.type === 'regular' && e.number != null)
    .sort((a, b) => (b.number ?? 0) - (a.number ?? 0));
  if (regular.length <= count) return regular;
  const step = (regular.length - 1) / (count - 1);
  return Array.from({ length: count }, (_, i) => regular[Math.round(i * step)]);
}

/** "240 Folgen · 31 Specials" (specials incl. boxes; omitted when none). */
export function seriesCountLabel(episodes: readonly Episode[]): string {
  const regular = episodes.filter((e) => e.type === 'regular').length;
  const specials = episodes.length - regular;
  const parts = [`${regular} ${regular === 1 ? 'Folge' : 'Folgen'}`];
  if (specials > 0) parts.push(`${specials} ${specials === 1 ? 'Special' : 'Specials'}`);
  return parts.join(' · ');
}
