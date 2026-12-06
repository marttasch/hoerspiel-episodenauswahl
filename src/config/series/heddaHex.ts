import type { SeriesConfig } from '@/types';
import { defaultPlatforms } from './platforms';

const base = `${import.meta.env.BASE_URL}series/hedda-hex/`;

export const heddaHex: SeriesConfig = {
  id: 'hedda-hex',
  name: 'Hedda Hex',
  shortName: 'Hedda Hex',
  group: 'kids',
  symbol: 'HEX',
  accent: { dark: '#C02C86', light: '#B0237A' },
  // No clean logo file available: headers show a wordmark.
  dataUrl: `${base}episodes.json`,
  assetBase: base,
  platforms: defaultPlatforms,
};
