import { useCallback, useEffect, useRef, useState } from 'react';
import { animate, motionValue, useReducedMotion } from 'motion/react';
import { RadioIcon } from '@/components/icons';
import { FavoriteButton } from '@/components/FavoriteButton';
import { EpisodesState } from '@/components/EpisodesState';
import { Description } from '@/components/episode/Description';
import { ShareButton } from '@/components/episode/ShareButton';
import { Dial } from '@/components/random/Dial';
import { dialPosition, numberAt, preloadImage, scanPath } from '@/components/random/scan';
import { SymbolBackdrop } from '@/components/SymbolBackdrop';
import { StreamingLinks } from '@/components/StreamingLinks';
import { episodePath } from '@/data/episodeRoutes';
import { pickRandomEpisode, randomCandidates } from '@/data/random';
import { useResolvedTheme, useRouteSeries } from '@/hooks';
import { displayTitle, formatDate } from '@/lib/format';
import { useAppStore } from '@/store/useAppStore';
import type { Episode, SeriesConfig } from '@/types';


/** Zufall: random pick with the radio dial ("Suchlauf"). */
export function RandomPage() {
  const series = useRouteSeries();
  const resolved = useResolvedTheme();

  return (
    <>
      <SymbolBackdrop symbol={series.symbol} />
      {/* Pinned to the top like Folge and filling <main> exactly: the header sits
          right below the status bar (cancels <main>'s top padding), the page
          never scrolls, only the description does. */}
      <section className="relative -mt-(--page-top) -mb-6 flex min-h-0 flex-1 flex-col overflow-hidden pt-[max(0.5rem,env(safe-area-inset-top))]">
        <div className="flex h-12 shrink-0 items-center">
          <img
            src={resolved === 'dark' ? series.logo.onDark : series.logo.onLight}
            alt={series.name}
            className="h-auto max-h-11 w-auto max-w-[180px]"
          />
        </div>
        <EpisodesState seriesId={series.id}>
          {/* Keyed per series: switching series never carries a pick or scan over. */}
          {(episodes) => <RandomPick key={series.id} series={series} episodes={episodes} />}
        </EpisodesState>
      </section>
    </>
  );
}

function coverUrl(series: SeriesConfig, episode: Episode) {
  return `${series.assetBase}${episode.cover}`;
}

function announce(episode: Episode) {
  return `Folge ${episode.number}: ${displayTitle(episode.title)}`;
}

function RandomPick({ series, episodes }: { series: SeriesConfig; episodes: Episode[] }) {
  const candidates = randomCandidates(episodes);
  const max = Math.max(0, ...candidates.map((e) => e.number ?? 0));
  const findCandidate = (id: string | undefined) => candidates.find((e) => e.id === id);

  const storedId = useAppStore((s) => s.picked[series.id]);
  const setPicked = useAppStore((s) => s.setPicked);
  const reducedMotion = useReducedMotion() ?? false;

  // What is on screen. During a scan the store already holds the new pick,
  // but cover, title and number only switch when the needle lands.
  const [shownId, setShownId] = useState(() => findCandidate(storedId)?.id);
  // A missing or outdated stored pick starts a scan right away (see effect).
  const [scanning, setScanning] = useState(() => shownId === undefined && candidates.length > 0);
  const [announcement, setAnnouncement] = useState('');

  const shown = findCandidate(shownId);
  const position = shown?.number != null ? dialPosition(shown.number, max) : 0;

  const needleRef = useRef<HTMLDivElement>(null);
  const flickerRef = useRef<HTMLSpanElement>(null);
  const mountedRef = useRef(false);
  const autoStartedRef = useRef(false);

  // A scan that outlives the page (tab change) just finishes on detached
  // nodes; the pick is already stored, only the reveal is skipped.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  /** Draw a new episode, store it, run the needle there, then reveal it. */
  const runScan = useCallback(
    async (from: number) => {
      const state = useAppStore.getState();
      const next = pickRandomEpisode(episodes, { recent: state.pickHistory[series.id] });
      if (!next || next.number == null) {
        setScanning(false);
        return;
      }
      setPicked(series.id, next.id);
      const to = dialPosition(next.number, max);
      const cover = preloadImage(coverUrl(series, next));

      // Refs are read per frame: the flicker number only mounts with the
      // re-render that `scanning` triggers.
      const update = (p: number) => {
        if (needleRef.current) needleRef.current.style.transform = `translateX(${p * 100}%)`;
        if (flickerRef.current) flickerRef.current.textContent = String(numberAt(p, max));
      };

      if (reducedMotion) {
        // No sweep: jump straight to the new position.
        update(to);
      } else {
        update(from);
        const { keyframes, times, ease, duration } = scanPath(from, to);
        await animate(motionValue(from), keyframes, {
          duration,
          times,
          ease,
          onUpdate: update,
        });
      }
      await cover;
      if (!mountedRef.current) return;
      setShownId(next.id);
      setScanning(false);
      setAnnouncement(announce(next));
    },
    [episodes, max, reducedMotion, series, setPicked],
  );

  // First open of a series (or the stored pick is gone): pick automatically.
  useEffect(() => {
    if (autoStartedRef.current || shownId !== undefined || candidates.length === 0) return;
    autoStartedRef.current = true;
    void runScan(0);
  }, [shownId, candidates.length, runScan]);

  const startScan = () => {
    if (scanning) return;
    setScanning(true);
    void runScan(position);
  };

  if (candidates.length === 0) {
    return <p className="text-muted">Keine Folgen für den Zufall vorhanden.</p>;
  }

  const title = shown ? displayTitle(shown.title) : 'Suchlauf …';

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {/* Share + heart sit in the header row above (h-12), opposite the series logo. */}
      <ShareButton
        title={shown ? `${series.name} – Folge ${shown.number}: ${displayTitle(shown.title)}` : series.name}
        url={shown ? new URL(episodePath(series.id, shown), window.location.origin).href : undefined}
        disabled={!shown || scanning}
        className="absolute -top-12 right-14"
      />
      <FavoriteButton
        seriesId={series.id}
        episodeId={shown?.id}
        disabled={scanning}
        className="absolute -top-12 right-0"
      />
      {/* Episode: takes what the bottom panel leaves; on short screens it is
          clipped (the description shrinks first), never the panel. */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="relative h-[calc(var(--cover)+62px)] shrink-0">
          {shown ? (
            <img
              key={shown.id}
              src={coverUrl(series, shown)}
              alt={`Cover: ${title}`}
              width={228}
              height={228}
              decoding="async"
              className="absolute top-4 left-1 size-(--cover) -rotate-3 animate-reveal rounded-md bg-surface object-cover shadow-(--cover-shadow)"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute top-4 left-1 size-(--cover) -rotate-3 rounded-md bg-surface shadow-(--cover-shadow)"
            />
          )}
          <span
            aria-hidden="true"
            className="label absolute right-1 bottom-(--cover-number) text-[11px] tracking-[0.2em] text-soft"
          >
            Folge
          </span>
          <span
            aria-hidden="true"
            data-testid="random-number"
            className="absolute right-0 bottom-0 font-display text-(length:--cover-number) leading-none font-bold tracking-[-0.04em] tabular-nums"
          >
            {scanning ? <span ref={flickerRef} /> : shown?.number}
          </span>
        </div>

        <div className="flex shrink-0 flex-col gap-1.5 px-1 pt-4">
          <div className="label text-xs text-muted">{shown ? formatDate(shown.date) : ' '}</div>
          <h1
            className={
              shown
                ? 'm-0 text-[32px] leading-[1.1] text-balance'
                : 'm-0 text-[32px] leading-[1.1] text-balance text-muted'
            }
          >
            {shown ? (
              <>
                <span className="sr-only">Folge {shown.number}: </span>
                {title}
              </>
            ) : (
              title
            )}
          </h1>
        </div>

        {shown && <StreamingLinks series={series} episode={shown} className="mx-1 mt-4 shrink-0" />}

        {shown && (
          <Description
            key={shown.id}
            text={shown.description}
            moreLink={shown.pageLink || undefined}
            className="mt-4"
          />
        )}
      </div>

      {/* Tuner + scan button pinned to the bottom of the screen, below the
          episode (laid out like Folge); always fully visible above the tab bar. */}
      <div className="flex shrink-0 flex-col gap-4 px-1 pt-3 pb-4">
        <Dial max={max} position={position} needleRef={needleRef} />
        <button
          type="button"
          onClick={startScan}
          disabled={scanning}
          className="label flex h-13 w-full items-center justify-between rounded-md bg-accent px-[18px] text-sm font-bold text-on-accent transition-opacity disabled:cursor-wait disabled:opacity-70"
        >
          Suchlauf starten
          <RadioIcon width={28} height={28} />
        </button>
      </div>

      <p aria-live="polite" role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
