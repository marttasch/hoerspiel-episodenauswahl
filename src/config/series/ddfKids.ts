import type { SeriesConfig } from '@/types';
import { defaultPlatforms } from './platforms';

const base = `${import.meta.env.BASE_URL}series/ddf-kids/`;

export const ddfKids: SeriesConfig = {
  id: 'ddf-kids',
  name: 'Die drei ??? Kids',
  shortName: 'Kids',
  group: 'kids',
  symbolColors: 'logo',
  symbol: '???',
  accent: { dark: '#0A6FC2', light: '#0A6FC2' },
  logo: { onDark: `${base}logo-on-dark.png`, onLight: `${base}logo-on-light.png` },
  dataUrl: `${base}episodes.json`,
  assetBase: base,
  platforms: defaultPlatforms,
};
