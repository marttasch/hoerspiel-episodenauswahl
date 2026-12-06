import type { SeriesConfig } from '@/types';
import { defaultPlatforms } from './platforms';

const base = `${import.meta.env.BASE_URL}series/tkkg/`;

export const tkkg: SeriesConfig = {
  id: 'tkkg',
  name: 'TKKG',
  shortName: 'TKKG',
  group: 'klassiker',
  symbol: 'TKKG',
  // tkkg.de colours: yellow on dark, navy on light (yellow text would be unreadable there).
  accent: { dark: '#FED915', light: '#0A2D73' },
  logo: { onDark: `${base}logo-on-dark.png`, onLight: `${base}logo-on-light.png` },
  dataUrl: `${base}episodes.json`,
  assetBase: base,
  platforms: defaultPlatforms,
};
