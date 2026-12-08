import { Link } from 'react-router';
import { ChevronRightIcon } from '@/components/icons';
import { useEpisodes, type ResolvedTheme } from '@/hooks';
import { cn } from '@/lib/utils';
import type { Episode, SeriesConfig } from '@/types';
import { collageEpisodes, seriesCountLabel } from './collage';

/** Covers in the collage: 5 columns × 3 rows. */
const COLLAGE_SIZE = 15;

/** Poster-style card: tilted cover collage, dark scrim, logo, name and counts. */
export function SeriesCard({
  series,
  active,
  theme,
}: {
  series: SeriesConfig;
  active: boolean;
  theme: ResolvedTheme;
}) {
  const state = useEpisodes(series.id, { keepIfNotCurrent: true });
  const episodes = state.status === 'ready' ? state.episodes : undefined;
  const accent = series.accent[theme];

  return (
    <Link
      to={`/${series.id}`}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'group relative isolate block h-[188px] overflow-hidden rounded-md border border-edge bg-surface no-underline',
        'shadow-(--cover-shadow) transition-transform duration-200 active:scale-[0.985]',
      )}
    >
      {episodes && <CoverCollage series={series} episodes={episodes} />}
      {/* Scrim: keeps logo and text readable on any cover, in both themes. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-black/95 via-black/60 to-black/15"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1 opacity-0 transition-opacity group-hover:opacity-100"
        style={{ backgroundColor: accent, opacity: active ? 1 : undefined }}
      />

      {active && (
        <span
          className="label absolute top-3 right-3 rounded-[2px] px-2 py-[5px] text-[10px] font-bold text-on-accent"
          style={{ backgroundColor: accent }}
        >
          Aktiv
        </span>
      )}

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
        <div className="flex min-w-0 flex-col gap-2">
          {/* Without a logo file the name below is enough. */}
          {series.logo && <img src={series.logo.onDark} alt="" className="h-9 w-auto self-start" />}
          <div className="flex flex-col gap-1">
            <h2 className="m-0 truncate text-[24px] leading-none tracking-[-0.01em] text-white">
              {series.name}
            </h2>
            <span className="label min-h-[1lh] text-[10px] tracking-[0.18em] text-white/70">
              {episodes ? seriesCountLabel(episodes) : ' '}
            </span>
          </div>
        </div>
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-md border border-white/25 bg-white/10 text-white backdrop-blur-sm transition-colors group-hover:bg-white/20"
        >
          <ChevronRightIcon />
        </span>
      </div>
    </Link>
  );
}

function CoverCollage({ series, episodes }: { series: SeriesConfig; episodes: Episode[] }) {
  const covers = collageEpisodes(episodes, COLLAGE_SIZE);
  return (
    <div aria-hidden="true" className="absolute inset-0 animate-reveal overflow-hidden">
      <div
        data-testid="cover-collage"
        className="absolute top-[-55%] left-[-18%] grid w-[136%] -rotate-[8deg] grid-cols-5 gap-1.5 transition-transform duration-700 ease-out group-hover:scale-105"
      >
        {covers.map((episode, i) => (
          <img
            key={`${episode.id}-${i}`}
            src={`${series.assetBase}${episode.cover}`}
            alt=""
            decoding="async"
            className="aspect-square w-full rounded-[2px] bg-black/40 object-cover"
          />
        ))}
      </div>
    </div>
  );
}
