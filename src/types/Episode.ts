/** Streaming platforms an episode can link to (keys of `Episode.links`). */
export type StreamingPlatform = 'spotify' | 'apple' | 'amazon' | 'deezer' | 'youtube' | 'horspielplayer';

/** `regular` episodes have a number; `special` and `box` don't. */
export type EpisodeType = 'regular' | 'special' | 'box';

/** One entry of `public/series/<id>/episodes.json` (see scraper/README.md). */
export interface Episode {
  /** Stable id: `<series>-<number>` or `<series>-<type>-<slug>`. */
  id: string;
  number: number | null;
  type: EpisodeType;
  title: string;
  /** ISO date `YYYY-MM-DD`; `null` when unknown (no source had it). */
  date: string | null;
  age: number | null;
  description: string;
  /** Relative to the series folder, e.g. `covers/ddf-047.webp`. */
  cover: string;
  links: Partial<Record<StreamingPlatform, string>>;
  pageLink: string;
}

export interface EpisodesFile {
  series: string;
  episodes: Episode[];
}
