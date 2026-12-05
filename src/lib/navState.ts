/**
 * Router state on links into an episode page, so the tab bar can keep the
 * tab the user came from highlighted. Without it (Suchen, shared links)
 * episode pages count as Suchen.
 */
export interface EpisodeLinkState {
  from: 'favoriten';
}

export const fromFavorites: EpisodeLinkState = { from: 'favoriten' };

export function cameFromFavorites(state: unknown): boolean {
  return typeof state === 'object' && state !== null && (state as Partial<EpisodeLinkState>).from === 'favoriten';
}
