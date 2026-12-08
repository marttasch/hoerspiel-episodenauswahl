import type { SeriesConfig } from '@/types';
import { defaultPlatforms } from './platforms';

const base = `${import.meta.env.BASE_URL}series/hedda-hex/`;

export const heddaHex: SeriesConfig = {
  id: 'hedda-hex',
  name: 'Hedda Hex',
  shortName: 'Hedda Hex',
  group: 'kids',
  symbol: 'HEX',
  // Lila of the logo's "Hedda" (owner decision 2026-12-08, was magenta).
  accent: { dark: '#B05CD6', light: '#7B2E9E' },
  // No clean logo file available: own text logo in Griffy
  // (`scraper/text_logos.py`), also the unblurred page backdrop.
  logo: { onDark: `${base}logo-on-dark.png`, onLight: `${base}logo-on-light.png` },
  backdrop: { type: 'logo' },
  dataUrl: `${base}episodes.json`,
  assetBase: base,
  platforms: defaultPlatforms,
};
