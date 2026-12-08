import type { SeriesConfig } from '@/types';

const base = `${import.meta.env.BASE_URL}series/asterix/`;

/**
 * No clean official logo file: headers show the wordmark, the whole name in
 * the Asterix yellow like the lettering of the albums.
 */
export const asterix: SeriesConfig = {
  id: 'asterix',
  name: 'Asterix',
  shortName: 'Asterix',
  group: 'klassiker',
  // The name-giving pun: Astérix comes from "astérisque", the asterisk.
  symbol: '*',
  wordmarkHighlight: 'Asterix',
  // The Asterix yellow of the album covers (bright in dark mode: dark ink
  // via --on-accent), deep ochre on light.
  accent: { dark: '#FFC61E', light: '#8A6E00' },
  dataUrl: `${base}episodes.json`,
  assetBase: base,
  // Only the platforms the episodes actually link to.
  platforms: { spotify: 'Spotify', apple: 'Apple Music', amazon: 'Amazon Music', deezer: 'Deezer' },
};
