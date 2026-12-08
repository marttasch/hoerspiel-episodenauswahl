import type { StreamingPlatform } from './Episode';

/** Section on the Serien screen: `klassiker` (all ages, also adults) or `kids`. */
export type SeriesGroup = 'klassiker' | 'kids';

export interface SeriesConfig {
  /** URL segment and data folder name, e.g. `ddf`. */
  id: string;
  /** Full display name, e.g. "Die drei ???". */
  name: string;
  shortName: string;
  /** Section on the Serien screen. */
  group: SeriesGroup;
  /** Signature glyph shown big in the background (phase 4). */
  symbol: string;
  /** Accent colour per resolved theme. White text is used on accent fills. */
  accent: { dark: string; light: string };
  /**
   * Logo with light lettering (for dark backgrounds) and dark lettering (for
   * light ones). Without one, headers show a wordmark (`SeriesLogo`).
   */
  logo?: { onDark: string; onLight: string };
  /**
   * Style of the background symbol: `logo` = white/red/blue like the "???" of
   * the DDF logos; `outline` = every glyph as a faint outline (no filled
   * glyph); default = outlines with the middle glyph filled in accent
   * (a single glyph is filled).
   */
  symbolColors?: 'logo' | 'outline';
  /**
   * Page background behind the hero on Zufall/Folge. Default (unset): the
   * series symbol as giant glyphs. `image`: the given bitmap (e.g. a series'
   * lettering logo) instead of the glyph, shown blurred and dimmed — it is
   * the backdrop, not content. `logo`: the series' own logo (theme variant),
   * unblurred, big at the top like the glyph (series whose look is a word,
   * e.g. Asterix, Wickie, Hedda Hex).
   */
  backdrop?: { type: 'image'; src: string } | { type: 'logo' };
  /** Part of the name shown in accent in the wordmark (series without logo); default `symbol`. */
  wordmarkHighlight?: string;
  /** URL of `episodes.json`. */
  dataUrl: string;
  /** Base URL that `Episode.cover` is relative to (ends with `/`). */
  assetBase: string;
  /** Display labels of the streaming platforms, in display order. */
  platforms: Partial<Record<StreamingPlatform, string>>;
}
