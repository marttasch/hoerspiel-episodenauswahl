import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { animate, motionValue, useReducedMotion } from 'motion/react';
import { ChevronLeftIcon, RadioIcon } from '@/components/icons';
import { FavoriteButton } from '@/components/FavoriteButton';
import { EpisodesState } from '@/components/EpisodesState';
import { Description } from '@/components/episode/Description';
import { EpisodeHero } from '@/components/episode/EpisodeHero';
import { ShareButton } from '@/components/episode/ShareButton';
import { Dial } from '@/components/random/Dial';
import { dialPosition, nearestByNumber, numberAt, preloadImage, scanPath } from '@/components/random/scan';
import { SeriesLogo } from '@/components/SeriesLogo';
import { SymbolBackdrop } from '@/components/SymbolBackdrop';
import { StreamingLinks } from '@/components/StreamingLinks';
import { episodePath } from '@/data/episodeRoutes';
import { pickRandomEpisode, randomCandidates } from '@/data/random';
import { useRouteSeries } from '@/hooks';
import { displayTitle, formatDate } from '@/lib/format';
import { useAppStore } from '@/store/useAppStore';
import type { Episode, SeriesConfig } from '@/types';


/** Zufall: random pick with the radio dial ("Suchlauf"). */
export function RandomPage() {
  const series = useRouteSeries();

  return (
    <>
      <SymbolBackdrop symbol={series.symbol} colors={series.symbolColors} />
      {/* Fills <main> exactly (cancels its bottom padding): the header sits right
          below the status bar, the page never scrolls, only the description does. */}
      <section className="relative -mb-6 flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex h-12 shrink-0 items-center">
          <SeriesLogo series={series} />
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

  /** Move the needle (and the flickering number) to dial position `p`, per frame. */
  const moveNeedle = useCallback(
    (p: number) => {
      // Refs are read per call: the flicker number only mounts with the
      // re-render that `scanning` triggers.
      if (needleRef.current) needleRef.current.style.transform = `translateX(${p * 100}%)`;
      if (flickerRef.current) flickerRef.current.textContent = String(numberAt(p, max));
    },
    [max],
  );

  /**
   * Store the next episode, run the needle there, then reveal it. `how`:
   * `random` draws one (radio-style sweep), `back` returns to the previous
   * pick (sweep), an episode tunes straight to it (short snap, dial drag/keys).
   */
  const runScan = useCallback(
    async (from: number, how: 'random' | 'back' | Episode = 'random') => {
      const state = useAppStore.getState();
      const history = state.pickHistory[series.id];
      const next =
        how === 'random'
          ? pickRandomEpisode(episodes, { recent: history })
          : how === 'back'
            ? randomCandidates(episodes).find((e) => e.id === history?.at(-2))
            : how;
      if (!next || next.number == null) {
        setScanning(false);
        return;
      }
      if (how === 'back') state.stepBackPick(series.id);
      else setPicked(series.id, next.id);
      const to = dialPosition(next.number, max);
      const cover = preloadImage(coverUrl(series, next));
      const update = moveNeedle;

      if (reducedMotion) {
        // No sweep: jump straight to the new position.
        update(to);
      } else if (typeof how === 'object') {
        // Tuned by hand: just settle on the nearest episode.
        await animate(motionValue(from), to, { duration: 0.25, ease: 'easeOut', onUpdate: update });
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
    [episodes, max, moveNeedle, reducedMotion, series, setPicked],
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

  // The pick before the current one, if it is still in the data.
  const previousId = useAppStore((s) => s.pickHistory[series.id]?.at(-2));
  const canGoBack = !scanning && findCandidate(previousId) !== undefined;

  const goBack = () => {
    if (!canGoBack) return;
    setScanning(true);
    void runScan(position, 'back');
  };

  // Tuning by hand: drag or tap the dial; on release it settles on the
  // nearest episode. Arrow keys step to the neighbouring episode.
  const dialRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<number | null>(null);
  const dialPoint = (clientX: number) => {
    const rect = dialRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return position;
    return Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
  };
  const tuneTo = (from: number, number: number) => {
    const next = nearestByNumber(candidates, number);
    if (!next) {
      setScanning(false);
      return;
    }
    setScanning(true);
    void runScan(from, next);
  };
  const onDialPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (scanning) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const p = dialPoint(event.clientX);
    dragRef.current = p;
    setScanning(true);
    moveNeedle(p);
  };
  const onDialPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current === null) return;
    const p = dialPoint(event.clientX);
    dragRef.current = p;
    moveNeedle(p);
  };
  const onDialPointerUp = () => {
    const p = dragRef.current;
    if (p === null) return;
    dragRef.current = null;
    tuneTo(p, numberAt(p, max));
  };
  const onDialKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (scanning || shown?.number == null) return;
    const current = shown.number;
    const numbers = candidates.flatMap((e) => (e.number == null ? [] : [e.number]));
    const step = (dir: 1 | -1, size = 1) => {
      const sorted = numbers.filter((n) => (dir > 0 ? n > current : n < current)).sort((a, b) => dir * (a - b));
      return sorted[Math.min(size, sorted.length) - 1];
    };
    const keys: Record<string, () => number | undefined> = {
      ArrowRight: () => step(1),
      ArrowUp: () => step(1),
      ArrowLeft: () => step(-1),
      ArrowDown: () => step(-1),
      PageUp: () => step(1, 10),
      PageDown: () => step(-1, 10),
      Home: () => Math.min(...numbers),
      End: () => Math.max(...numbers),
    };
    const key = keys[event.key];
    if (!key) return;
    event.preventDefault();
    const target = key();
    if (target === undefined || target === current) return;
    tuneTo(position, target);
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
        <EpisodeHero
          cover={shown && { key: shown.id, src: coverUrl(series, shown), alt: `Cover: ${title}` }}
          number={scanning ? <span ref={flickerRef} /> : (shown?.number ?? '')}
          numberTestId="random-number"
          meta={(shown && formatDate(shown.date)) || '\u00a0'}
          pending={!shown}
          title={
            shown ? (
              <>
                <span className="sr-only">Folge {shown.number}: </span>
                {title}
              </>
            ) : (
              title
            )
          }
        />

        {shown && <StreamingLinks series={series} episode={shown} className="mx-1 mt-3 shrink-0" />}

        {shown && (
          <Description
            key={shown.id}
            text={shown.description}
            moreLink={shown.pageLink || undefined}
            className="mt-2"
          />
        )}
      </div>

      {/* Tuner + scan button in one compact row pinned to the bottom of the
          screen, below the episode (laid out like Folge); always fully visible
          above the tab bar. */}
      <div className="flex shrink-0 items-center gap-3 px-1 pt-2 pb-3">
        <button
          type="button"
          onClick={goBack}
          disabled={!canGoBack}
          aria-label="Vorherige Folge"
          className="flex size-11 shrink-0 items-center justify-center rounded-md border border-edge bg-glass text-text backdrop-blur-sm transition-[opacity,transform] active:scale-95 disabled:opacity-35"
        >
          <ChevronLeftIcon width={20} height={20} />
        </button>
        {/* Drag or tap to tune by hand; a slider for keyboard and screen readers. */}
        <div
          ref={dialRef}
          role="slider"
          tabIndex={0}
          aria-label="Folge einstellen"
          aria-valuemin={1}
          aria-valuemax={max}
          aria-valuenow={shown?.number ?? undefined}
          aria-valuetext={shown ? announce(shown) : undefined}
          aria-disabled={scanning || undefined}
          onPointerDown={onDialPointerDown}
          onPointerMove={onDialPointerMove}
          onPointerUp={onDialPointerUp}
          onPointerCancel={onDialPointerUp}
          onKeyDown={onDialKeyDown}
          className="-my-2 min-w-0 flex-1 cursor-grab touch-none rounded-md py-2 select-none focus-visible:outline-offset-4 active:cursor-grabbing"
        >
          <Dial max={max} position={position} needleRef={needleRef} />
        </div>
        <button
          type="button"
          onClick={startScan}
          disabled={scanning}
          aria-label="Suchlauf starten"
          className="label flex h-11 shrink-0 items-center gap-2 rounded-md bg-accent pr-3 pl-2.5 text-left text-[10px] leading-[1.15] font-bold tracking-[0.12em] text-on-accent transition-opacity disabled:cursor-wait disabled:opacity-70"
        >
          <RadioIcon width={22} height={22} />
          <span aria-hidden="true">
            Suchlauf
            <br />
            starten
          </span>
        </button>
      </div>

      <p aria-live="polite" role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
