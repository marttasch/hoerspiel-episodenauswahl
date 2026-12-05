import { Link } from 'react-router';
import { episodePath } from '@/data/episodeRoutes';
import { displayTitle, episodeLabel } from '@/lib/format';
import type { Episode, SeriesConfig } from '@/types';

/** 3-column cover grid; each card links to the episode page. */
export function EpisodeGrid({ series, episodes }: { series: SeriesConfig; episodes: Episode[] }) {
  return (
    <ul className="m-0 grid list-none grid-cols-3 gap-x-3 gap-y-5 p-0">
      {episodes.map((episode) => (
        <li key={episode.id}>
          <Link
            to={episodePath(series.id, episode)}
            className="group flex flex-col gap-1.5 no-underline"
          >
            <img
              src={`${series.assetBase}${episode.cover}`}
              alt=""
              width={160}
              height={160}
              loading="lazy"
              decoding="async"
              className="aspect-square w-full rounded-md bg-surface object-cover transition-opacity group-hover:opacity-85"
            />
            <span className="label text-[10px] tracking-[0.14em] text-muted">{episodeLabel(episode)}</span>
            <span className="line-clamp-3 text-[13px] leading-[1.3] font-medium group-hover:text-accent">
              {displayTitle(episode.title)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
