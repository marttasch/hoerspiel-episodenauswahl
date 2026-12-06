import type { SeriesConfig } from '@/types';
import { defaultPlatforms } from './platforms';

const base = `${import.meta.env.BASE_URL}series/ddf/`;

export const ddf: SeriesConfig = {
  id: 'ddf',
  name: 'Die drei ???',
  shortName: 'Die drei ???',
  group: 'klassiker',
  symbolColors: 'logo',
  symbol: '???',
  accent: { dark: '#D7191F', light: '#D7191F' },
  logo: { onDark: `${base}logo-on-dark.png`, onLight: `${base}logo-on-light.png` },
  dataUrl: `${base}episodes.json`,
  assetBase: base,
  platforms: defaultPlatforms,
};
