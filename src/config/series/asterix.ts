import type { SeriesConfig } from '@/types';

const base = `${import.meta.env.BASE_URL}series/asterix/`;

/**
 * Official lettering (public-domain vector from Wikimedia Commons, recoloured
 * and given its asterisk in `scraper/asterix_logo.py`): yellow letters + red
 * asterisk on dark, the official red lettering on light.
 */
export const asterix: SeriesConfig = {
  id: 'asterix',
  name: 'Asterix',
  shortName: 'Asterix',
  group: 'klassiker',
  // The name-giving pun: Astérix comes from "astérisque", the asterisk.
  // Only the wordmark fallback of the header uses it (whole name highlighted).
  symbol: '*',
  wordmarkHighlight: 'Asterix',
  // The official lettering (yellow + red asterisk on black, blurred) instead
  // of the giant glyph — a lone "*" reads as a footnote mark, not the logo.
  backdrop: { type: 'image', src: `${base}backdrop.png` },
  logo: { onDark: `${base}logo-on-dark.png`, onLight: `${base}logo-on-light.png` },
  // Gaulish forest green (owner decision 2026-12-07; the yellow lives on in
  // the backdrop): lively green in dark mode (dark ink via --on-accent),
  // deep forest green on light. Distinct from Wickie's nordic blue.
  accent: { dark: '#3E9B4F', light: '#2E6B3E' },
  dataUrl: `${base}episodes.json`,
  assetBase: base,
  // Only the platforms the episodes actually link to.
  platforms: { spotify: 'Spotify', apple: 'Apple Music', amazon: 'Amazon Music', deezer: 'Deezer' },
};
