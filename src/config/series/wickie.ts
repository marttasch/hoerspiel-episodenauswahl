import type { SeriesConfig } from '@/types';

const base = `${import.meta.env.BASE_URL}series/wickie/`;

/**
 * No clean official wordmark exists (play-europa only offers CGI-era
 * character art): own text logo in Luckiest Guy, amber with dark outline (`scraper/text_logos.py`),
 * also the unblurred page backdrop.
 */
export const wickie: SeriesConfig = {
  id: 'wickie',
  name: 'Wickie',
  shortName: 'Wickie',
  group: 'kids',
  symbol: 'W',
  logo: { onDark: `${base}logo-on-dark.png`, onLight: `${base}logo-on-light.png` },
  backdrop: { type: 'logo' },
  // Amber of the cover lettering (owner decision 2026-12-08, was nordic
  // blue): bright in dark mode (dark ink via --on-accent), burnt amber on light.
  accent: { dark: '#E8820C', light: '#A35400' },
  dataUrl: `${base}episodes.json`,
  assetBase: base,
  // Only the platforms the episodes actually link to.
  platforms: { spotify: 'Spotify', apple: 'Apple Music', amazon: 'Amazon Music', deezer: 'Deezer', youtube: 'YouTube Music' },
};
