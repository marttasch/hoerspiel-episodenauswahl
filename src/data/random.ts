import type { Episode } from '@/types';

/** Episodes that can be drawn at random: only `regular` ones. */
export function randomCandidates(episodes: readonly Episode[]): Episode[] {
  return episodes.filter((e) => e.type === 'regular');
}

export interface PickOptions {
  /** Returns a number in [0, 1). Defaults to Math.random. */
  random?: () => number;
  /**
   * Ids of recent picks (oldest first) to avoid. If that leaves nothing,
   * only the most recent one is avoided; if even that leaves nothing (a
   * single candidate), it may be drawn again.
   */
  recent?: readonly string[];
}

/** Pick a random regular episode, or `undefined` if there is none. */
export function pickRandomEpisode(
  episodes: readonly Episode[],
  { random = Math.random, recent = [] }: PickOptions = {},
): Episode | undefined {
  const all = randomCandidates(episodes);
  if (all.length === 0) return undefined;

  const avoid = new Set(recent);
  let candidates = all.filter((e) => !avoid.has(e.id));
  if (candidates.length === 0) {
    const last = recent.at(-1);
    candidates = all.filter((e) => e.id !== last);
  }
  if (candidates.length === 0) candidates = all;

  const index = Math.min(Math.floor(random() * candidates.length), candidates.length - 1);
  return candidates[index];
}
