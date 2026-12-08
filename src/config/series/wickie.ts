import type { SeriesConfig } from '@/types';

const base = `${import.meta.env.BASE_URL}series/wickie/`;

/**
 * No clean official wordmark exists (play-europa only offers CGI-era
 * character art): own text logo in Luckiest Guy (`scraper/text_logos.py`),
 * also the unblurred page backdrop.
 */
export const wickie: SeriesConfig = {
  id: 'wickie',
  name: 'Wickie',
  shortName: 'Wickie',
  group: 'kids',
  symbol: 'W',
  // Nordic sea blue of the classic cover art (bright in dark mode: dark ink
  // via --on-accent), deep teal on light.
  logo: { onDark: `${base}logo-on-dark.png`, onLight: `${base}logo-on-light.png` },
  backdrop: { type: 'logo' },
  accent: { dark: '#4FA8C9', light: '#0F5F7A' },
  dataUrl: `${base}episodes.json`,
  assetBase: base,
  // Only the platforms the episodes actually link to.
  platforms: { spotify: 'Spotify', apple: 'Apple Music', amazon: 'Amazon Music', deezer: 'Deezer', youtube: 'YouTube Music' },
};
