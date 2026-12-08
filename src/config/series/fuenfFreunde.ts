import type { SeriesConfig } from '@/types';
import { defaultPlatforms } from './platforms';

const base = `${import.meta.env.BASE_URL}series/fuenf-freunde/`;

/**
 * Official lettering ("Enid Blyton / Fünf Freunde"), keyed out of
 * play-europa's covers (`scraper/text_logos.py`): white on dark, dark
 * ink on light.
 */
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
  logo: { onDark: `${base}logo-on-dark.png`, onLight: `${base}logo-on-light.png` },
  // Kirrin Bay sea teal (owner decision 2026-12-08, was sepia/amber, too
  // close to Wickie's amber): bright teal in dark mode (dark ink via
  // --on-accent), deep sea teal on light.
  accent: { dark: '#35B5A8', light: '#1F6F68' },
  dataUrl: `${base}episodes.json`,
  assetBase: base,
  platforms: defaultPlatforms,
};
