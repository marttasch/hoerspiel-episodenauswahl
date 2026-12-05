import { useCallback, useEffect } from 'react';
import { loadEpisodes, type LoadOptions } from '@/data/loadEpisodes';
import { useAppStore, type EpisodesEntry } from '@/store/useAppStore';

const loading: EpisodesEntry = { status: 'loading' };

/**
 * Episode data of a series from the in-memory cache; starts loading it if
 * needed. Only ever returns data stored under `seriesId`. Loads only for the
 * current series unless `keepIfNotCurrent` is set (series picker).
 */
export function useEpisodes(
  seriesId: string,
  { keepIfNotCurrent = false }: LoadOptions = {},
): EpisodesEntry & { retry: () => void } {
  const entry = useAppStore((s) => s.episodes[seriesId]);
  const isCurrent = useAppStore((s) => s.currentSeries === seriesId);
  const shouldLoad = isCurrent || keepIfNotCurrent;

  useEffect(() => {
    if (shouldLoad && entry === undefined) void loadEpisodes(seriesId, fetch, { keepIfNotCurrent });
  }, [seriesId, shouldLoad, entry, keepIfNotCurrent]);

  const retry = useCallback(
    () => void loadEpisodes(seriesId, fetch, { keepIfNotCurrent }),
    [seriesId, keepIfNotCurrent],
  );
  return { ...(entry ?? loading), retry };
}
