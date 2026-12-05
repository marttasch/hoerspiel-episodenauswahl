import type { Episode } from '@/types';

/** Episodes that can be drawn at random: only `regular` ones. */
export function randomCandidates(episodes: readonly Episode[]): Episode[] {
  return episodes.filter((e) => e.type === 'regular');
}

/**
 * Pick a random regular episode, or `undefined` if there is none.
 * `random` returns a number in [0, 1) (defaults to Math.random).
 */
export function pickRandomEpisode(
  episodes: readonly Episode[],
  random: () => number = Math.random,
): Episode | undefined {
  const candidates = randomCandidates(episodes);
  if (candidates.length === 0) return undefined;
  const index = Math.min(Math.floor(random() * candidates.length), candidates.length - 1);
  return candidates[index];
}
