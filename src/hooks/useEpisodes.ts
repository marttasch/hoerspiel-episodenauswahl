import { useCallback, useEffect } from 'react';
import { loadEpisodes } from '@/data/loadEpisodes';
import { useAppStore, type EpisodesEntry } from '@/store/useAppStore';

const loading: EpisodesEntry = { status: 'loading' };

/**
 * Episode data of a series from the in-memory cache; starts loading it if
 * needed. Only ever returns data stored under `seriesId`.
 */
export function useEpisodes(seriesId: string): EpisodesEntry & { retry: () => void } {
  const entry = useAppStore((s) => s.episodes[seriesId]);
  const isCurrent = useAppStore((s) => s.currentSeries === seriesId);

  useEffect(() => {
    if (isCurrent && entry === undefined) void loadEpisodes(seriesId);
  }, [seriesId, isCurrent, entry]);

  const retry = useCallback(() => void loadEpisodes(seriesId), [seriesId]);
  return { ...(entry ?? loading), retry };
}
