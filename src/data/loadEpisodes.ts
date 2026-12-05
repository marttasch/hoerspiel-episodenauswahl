import { getSeries } from '@/config/series';
import { useAppStore } from '@/store/useAppStore';
import type { Episode, EpisodesFile } from '@/types';

type Fetch = typeof fetch;

export interface LoadOptions {
  /**
   * Keep the response even if the series is not the current one (series
   * picker, which shows every series at once). Data is still only ever
   * stored under the id it was requested for.
   */
  keepIfNotCurrent?: boolean;
}

/** Requests in flight, per series id, so concurrent callers share one fetch. */
const inFlight = new Map<string, Promise<void>>();

function isEpisodesFile(data: unknown, seriesId: string): data is EpisodesFile {
  if (!data || typeof data !== 'object') return false;
  const d = data as Partial<EpisodesFile>;
  return d.series === seriesId && Array.isArray(d.episodes);
}

/**
 * Load the episodes of a series into the store's in-memory cache.
 *
 * - Data is cached per series id; a series that is already loaded or loading
 *   is not fetched again.
 * - Responses are only stored under the id they were requested for, and only
 *   if that series is still the current one when they arrive. Otherwise they
 *   are dropped (and the entry reset), so a late response can never show up
 *   for another series – unless `keepIfNotCurrent` is set.
 */
export function loadEpisodes(
  seriesId: string,
  fetchImpl: Fetch = fetch,
  { keepIfNotCurrent = false }: LoadOptions = {},
): Promise<void> {
  const series = getSeries(seriesId);
  if (!series) return Promise.reject(new Error(`Unbekannte Serie: ${seriesId}`));

  const { episodes, setEpisodesEntry } = useAppStore.getState();
  const entry = episodes[seriesId];
  if (entry?.status === 'ready') return Promise.resolve();
  const pending = inFlight.get(seriesId);
  if (pending) return pending;

  setEpisodesEntry(seriesId, { status: 'loading' });

  const isStale = () =>
    !keepIfNotCurrent && useAppStore.getState().currentSeries !== seriesId;

  const request = (async () => {
    try {
      const response = await fetchImpl(series.dataUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data: unknown = await response.json();
      if (!isEpisodesFile(data, seriesId)) throw new Error('Ungültige Episodendaten');
      if (isStale()) {
        setEpisodesEntry(seriesId, undefined);
        return;
      }
      setEpisodesEntry(seriesId, { status: 'ready', episodes: data.episodes as Episode[] });
    } catch (error) {
      if (isStale()) {
        setEpisodesEntry(seriesId, undefined);
        return;
      }
      setEpisodesEntry(seriesId, {
        status: 'error',
        error: error instanceof Error ? error.message : String(error),
      });
    } finally {
      inFlight.delete(seriesId);
    }
  })();

  inFlight.set(seriesId, request);
  return request;
}

/** Test helper: forget requests in flight. */
export function resetEpisodeRequests() {
  inFlight.clear();
}
