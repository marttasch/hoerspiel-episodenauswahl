import type { SeriesConfig } from '@/types';

const base = `${import.meta.env.BASE_URL}series/minions-gru/`;

/** No clean official logo available: wordmark with "Minions" in accent. */
export const minionsGru: SeriesConfig = {
  id: 'minions-gru',
  name: 'Minions & Gru',
  shortName: 'Minions',
  group: 'kids',
  symbol: 'M&G',
  wordmarkHighlight: 'Minions',
  // Minion yellow in dark mode (bright: dark ink via --on-accent), ochre on light.
  accent: { dark: '#FFE23E', light: '#9A7B00' },
  dataUrl: `${base}episodes.json`,
  assetBase: base,
  // Only the platforms the episodes actually link to.
  platforms: { spotify: 'Spotify', apple: 'Apple Music', deezer: 'Deezer', youtube: 'YouTube Music' },
};
