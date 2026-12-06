import type { SeriesConfig } from '@/types';
import { defaultPlatforms } from './platforms';

const base = `${import.meta.env.BASE_URL}series/drei-ausrufezeichen/`;

export const dreiAusrufezeichen: SeriesConfig = {
  id: 'drei-ausrufezeichen',
  name: 'Die drei !!!',
  shortName: 'Die drei !!!',
  group: 'klassiker',
  symbol: '!!!',
  // Purple of the logo's middle "!" (lighter on dark for contrast).
  accent: { dark: '#9D6FD6', light: '#582885' },
  logo: { onDark: `${base}logo-on-dark.png`, onLight: `${base}logo-on-light.png` },
  dataUrl: `${base}episodes.json`,
  assetBase: base,
  platforms: defaultPlatforms,
};
