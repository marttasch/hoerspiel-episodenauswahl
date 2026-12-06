import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ddf } from '@/config/series/ddf';
import { ddfKids } from '@/config/series/ddfKids';
import { useAppStore } from '@/store/useAppStore';
import { jsonResponse, makeEpisode } from '@/test/fixtures';
import { resetStore } from '@/test/resetStore';
import { loadEpisodes } from './loadEpisodes';

const ddfFile = { series: 'ddf', episodes: [makeEpisode({ id: 'ddf-001', number: 1 })] };
const kidsFile = { series: 'ddf-kids', episodes: [makeEpisode({ id: 'ddf-kids-001', number: 1 })] };

/** A fetch whose responses are resolved by hand, per URL. */
function deferredFetch() {
  const pending = new Map<string, (r: Response) => void>();
  const fetchImpl = vi.fn(
    (url: string | URL | Request) =>
      new Promise<Response>((resolve) => pending.set(String(url), resolve)),
  ) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
  const respond = (url: string, body: unknown, status?: number) => {
    const resolve = pending.get(url);
    if (!resolve) throw new Error(`no request for ${url}`);
    pending.delete(url);
    resolve(jsonResponse(body, status));
  };
  return { fetchImpl, respond };
}

const entry = (id: string) => useAppStore.getState().episodes[id];

describe('loadEpisodes', () => {
  beforeEach(() => resetStore());

  it('loads and caches episodes under the series id', async () => {
    useAppStore.getState().setCurrentSeries('ddf');
    const fetchImpl = vi.fn(async () => jsonResponse(ddfFile));
    await loadEpisodes('ddf', fetchImpl);
    expect(fetchImpl).toHaveBeenCalledWith(ddf.dataUrl);
    expect(entry('ddf')).toEqual({ status: 'ready', episodes: ddfFile.episodes });

    await loadEpisodes('ddf', fetchImpl);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('shares one request between concurrent callers', async () => {
    useAppStore.getState().setCurrentSeries('ddf');
    const { fetchImpl, respond } = deferredFetch();
    const a = loadEpisodes('ddf', fetchImpl);
    const b = loadEpisodes('ddf', fetchImpl);
    expect(entry('ddf')).toEqual({ status: 'loading' });
    respond(ddf.dataUrl, ddfFile);
    await Promise.all([a, b]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('never stores one series’ data under another series', async () => {
    const { fetchImpl, respond } = deferredFetch();
    useAppStore.getState().setCurrentSeries('ddf');
    const ddfRequest = loadEpisodes('ddf', fetchImpl);

    // Switch series while the ddf request is still running.
    useAppStore.getState().setCurrentSeries('ddf-kids');
    const kidsRequest = loadEpisodes('ddf-kids', fetchImpl);

    respond(ddfKids.dataUrl, kidsFile);
    await kidsRequest;
    respond(ddf.dataUrl, ddfFile);
    await ddfRequest;

    const kids = entry('ddf-kids');
    expect(kids).toEqual({ status: 'ready', episodes: kidsFile.episodes });
    // The late ddf response is ignored: ddf is no longer current.
    expect(entry('ddf')).toBeUndefined();
  });

  it('ignores a stale response and loads again when the series becomes current', async () => {
    const { fetchImpl, respond } = deferredFetch();
    useAppStore.getState().setCurrentSeries('ddf');
    const first = loadEpisodes('ddf', fetchImpl);
    useAppStore.getState().setCurrentSeries('ddf-kids');
    respond(ddf.dataUrl, ddfFile);
    await first;
    expect(entry('ddf')).toBeUndefined();

    useAppStore.getState().setCurrentSeries('ddf');
    const second = loadEpisodes('ddf', fetchImpl);
    respond(ddf.dataUrl, ddfFile);
    await second;
    expect(entry('ddf')).toEqual({ status: 'ready', episodes: ddfFile.episodes });
  });

  it('keeps a response for a series that is not current when asked to (series picker)', async () => {
    useAppStore.getState().setCurrentSeries('ddf');
    await loadEpisodes('ddf-kids', vi.fn(async () => jsonResponse(kidsFile)), {
      keepIfNotCurrent: true,
    });
    expect(entry('ddf-kids')).toEqual({ status: 'ready', episodes: kidsFile.episodes });
    expect(entry('ddf')).toBeUndefined();
  });

  it('rejects data that belongs to another series', async () => {
    useAppStore.getState().setCurrentSeries('ddf');
    await loadEpisodes('ddf', vi.fn(async () => jsonResponse(kidsFile)));
    expect(entry('ddf')).toMatchObject({ status: 'error' });
  });

  it('records HTTP errors and can retry', async () => {
    useAppStore.getState().setCurrentSeries('ddf');
    await loadEpisodes('ddf', vi.fn(async () => jsonResponse({}, 500)));
    expect(entry('ddf')).toEqual({ status: 'error', error: 'HTTP 500' });

    await loadEpisodes('ddf', vi.fn(async () => jsonResponse(ddfFile)));
    expect(entry('ddf')).toMatchObject({ status: 'ready' });
  });

  it('rejects unknown series', async () => {
    await expect(loadEpisodes('benjamin-bluemchen', vi.fn())).rejects.toThrow('Unbekannte Serie');
  });
});
