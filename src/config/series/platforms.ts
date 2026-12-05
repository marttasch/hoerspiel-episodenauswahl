import type { StreamingPlatform } from '@/types';

/** Default labels for streaming platforms, in display order. */
export const defaultPlatforms: Record<StreamingPlatform, string> = {
  spotify: 'Spotify',
  apple: 'Apple Music',
  amazon: 'Amazon Music',
  deezer: 'Deezer',
  youtube: 'YouTube Music',
  horspielplayer: 'Hörspielplayer',
};
