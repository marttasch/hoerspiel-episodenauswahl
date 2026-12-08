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
  // Old sepia/amber: aged-paper, case-file feel for the detective series
  // (owner decision 2026-12-07, was the lime green of play-europa's header).
  // Amber in dark mode (dark ink via --on-accent), sepia brown on light.
  accent: { dark: '#D9A24B', light: '#87571F' },
  dataUrl: `${base}episodes.json`,
  assetBase: base,
  platforms: defaultPlatforms,
};
