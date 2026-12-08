import type { SeriesConfig } from '@/types';
import { defaultPlatforms } from './platforms';

const base = `${import.meta.env.BASE_URL}series/fuenf-freunde/`;

/** No clean official logo available: wordmark with "Fünf" in accent. */
export const fuenfFreunde: SeriesConfig = {
  id: 'fuenf-freunde',
  name: 'Fünf Freunde',
  shortName: 'Fünf Freunde',
  group: 'klassiker',
  symbol: '5',
  // Backdrop "5" as a faint outline like the other series' symbols
  // (single glyphs are filled by default).
  symbolColors: 'outline',
  wordmarkHighlight: 'Fünf',
  // Lime green of the series header on play-europa.de (darker on light for contrast).
  accent: { dark: '#9CCB2C', light: '#3D7A16' },
  dataUrl: `${base}episodes.json`,
  assetBase: base,
  platforms: defaultPlatforms,
};
