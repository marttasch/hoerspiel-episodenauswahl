import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router';
import { EpisodesState } from '@/components/EpisodesState';
import { HeartIcon } from '@/components/icons';
import { PageHeading } from '@/components/PageHeading';
import { SeriesLogo } from '@/components/SeriesLogo';
import { StickyPageHeader } from '@/components/StickyPageHeader';
import { episodePath } from '@/data/episodeRoutes';
import { useRouteSeries } from '@/hooks';
import { displayTitle, episodeLabel, labelWithYear } from '@/lib/format';
import { fromFavorites } from '@/lib/navState';
import { selectFavorites, useAppStore } from '@/store/useAppStore';
import type { Episode, SeriesConfig } from '@/types';

/** How long the "Rückgängig" bar stays after removing a favourite. */
const UNDO_MS = 5000;

/** Favoriten: the series' favourites, last added first, removable with undo. */
export function FavoritesPage() {
  const series = useRouteSeries();
  return (
    // Starts at the very top of <main> (cancels its top padding); header pinned like Suchen.
    <section className="-mt-(--page-top) flex flex-col">
      <StickyPageHeader>
        <PageHeading eyebrow={<SeriesLogo series={series} />}>Favoriten</PageHeading>
      </StickyPageHeader>
      <div className="flex flex-col pt-1">
        <EpisodesState seriesId={series.id}>
          {/* Keyed per series: a pending undo never carries over. */}
          {(episodes) => <FavoritesList key={series.id} series={series} episodes={episodes} />}
        </EpisodesState>
      </div>
    </section>
  );
}

interface Removed {
  episode: Episode;
  /** Position in the stored list (oldest first), for undo. */
  index: number;
}

function FavoritesList({ series, episodes }: { series: SeriesConfig; episodes: Episode[] }) {
  const favoriteIds = useAppStore(selectFavorites(series.id));
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const restoreFavorite = useAppStore((s) => s.restoreFavorite);
  const [removed, setRemoved] = useState<Removed | null>(null);

  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [removed]);

  // Stored oldest first; ids no longer in the data are skipped.
  const byId = new Map(episodes.map((e) => [e.id, e]));
  const favorites = favoriteIds
    .flatMap((id) => byId.get(id) ?? [])
    .reverse();

  const remove = (episode: Episode) => {
    setRemoved({ episode, index: favoriteIds.indexOf(episode.id) });
    toggleFavorite(series.id, episode.id);
  };

  const undo = () => {
    if (!removed) return;
    restoreFavorite(series.id, removed.episode.id, removed.index);
    setRemoved(null);
  };

  return (
    <>
      <div className="flex flex-col gap-3">
        {favorites.length > 0 && (
          <p className="label m-0 text-[11px] text-muted">
            {favorites.length === 1 ? '1 Folge' : `${favorites.length} Folgen`}
          </p>
        )}
        {/* Always mounted, so even the last row fades out. */}
        <ul className="m-0 flex list-none flex-col p-0">
          {/* No animation on first render; removed rows fade out, restored ones fade in. */}
          <AnimatePresence initial={false}>
            {favorites.map((episode) => (
              <FavoriteRow key={episode.id} series={series} episode={episode} onRemove={remove} />
            ))}
          </AnimatePresence>
        </ul>
        {favorites.length === 0 && <EmptyState seriesId={series.id} />}
      </div>

      {removed && (
        <div
          role="status"
          className="fixed bottom-[calc(4.5rem+max(0.5rem,env(safe-area-inset-bottom)))] left-1/2 z-20 flex w-[min(440px,calc(100%-2.5rem))] -translate-x-1/2 items-center justify-between gap-3 rounded-md bg-text py-1 pr-1 pl-4 text-bg shadow-lg"
        >
          <span className="min-w-0 truncate text-sm">{episodeLabel(removed.episode)} entfernt</span>
          <button
            type="button"
            onClick={undo}
            className="label h-11 shrink-0 rounded-md px-3 text-[11px] text-bg hover:bg-bg/10"
          >
            Rückgängig
          </button>
        </div>
      )}
    </>
  );
}

function FavoriteRow({
  series,
  episode,
  onRemove,
}: {
  series: SeriesConfig;
  episode: Episode;
  onRemove: (episode: Episode) => void;
}) {
  const label = episodeLabel(episode);
  const reducedMotion = useReducedMotion() ?? false;
  // Opacity fade, never clipped: on remove the card fades out first, then the
  // gap closes; on undo the gap opens first, then the card fades in.
  const t = (duration: number, delay = 0) =>
    reducedMotion ? { duration: 0 } : { duration, delay, ease: 'easeInOut' as const };
  return (
    <motion.li
      initial={{ opacity: 0, height: 0, marginBottom: 0 }}
      animate={{
        opacity: 1,
        height: 'auto',
        marginBottom: 10,
        pointerEvents: 'auto',
        transition: { opacity: t(0.35, 0.2), height: t(0.25), marginBottom: t(0.25) },
      }}
      exit={{
        opacity: 0,
        height: 0,
        marginBottom: 0,
        pointerEvents: 'none',
        transition: { opacity: t(0.35), height: t(0.25, 0.3), marginBottom: t(0.25, 0.3) },
      }}
    >
      {/* Heart sits in the top-right corner, so title and description get the full width. */}
      <div className="relative rounded-md bg-surface p-2.5">
        <Link
          to={episodePath(series.id, episode)}
          state={fromFavorites}
          className="group flex min-w-0 items-start gap-3.5 no-underline"
        >
          <img
            src={`${series.assetBase}${episode.cover}`}
            alt=""
            width={128}
            height={128}
            loading="lazy"
            decoding="async"
            className="size-32 shrink-0 rounded-md bg-bg object-cover"
          />
          <span className="flex min-w-0 flex-col gap-1.5 pt-1">
            <span className="label pr-10 text-[11px] tracking-[0.14em] text-muted">
              {labelWithYear(episode)}
            </span>
            <span className="line-clamp-2 font-display text-[19px] leading-[1.2] font-bold group-hover:text-accent">
              {displayTitle(episode.title)}
            </span>
            {episode.description.trim() !== '' && (
              <span aria-hidden="true" className="line-clamp-3 text-[13px] leading-[1.45] text-muted">
                {episode.description}
              </span>
            )}
          </span>
        </Link>
        <button
          type="button"
          onClick={() => onRemove(episode)}
          aria-label={`${label} aus Favoriten entfernen`}
          className="absolute top-1 right-1 flex size-11 items-center justify-center rounded-md text-accent transition-colors hover:bg-accent-tint active:scale-95"
        >
          <HeartIcon width={22} height={22} fill="currentColor" />
        </button>
      </div>
    </motion.li>
  );
}

function EmptyState({ seriesId }: { seriesId: string }) {
  return (
    <div className="flex flex-col items-start gap-5 pt-2">
      <div className="flex items-start gap-3 text-soft">
        <HeartIcon width={22} height={22} className="mt-0.5 shrink-0 text-accent" />
        <p className="m-0 leading-relaxed">Tippe auf das Herz bei einer Folge, um sie hier zu sammeln.</p>
      </div>
      <div className="flex w-full flex-col gap-2.5">
        <Link
          to={`/${seriesId}`}
          className="label flex h-12 items-center justify-center rounded-md bg-accent px-3 text-[11px] font-bold text-on-accent no-underline"
        >
          Zum Suchlauf
        </Link>
        <Link
          to={`/${seriesId}/suchen`}
          className="label flex h-12 items-center justify-center rounded-md border border-edge px-3 text-[11px] text-text no-underline"
        >
          Folgen durchsuchen
        </Link>
      </div>
    </div>
  );
}
