import { Link } from 'react-router';
import { episodePath } from '@/data/episodeRoutes';
import type { Episode } from '@/types';

const typeLabel = { special: 'Special', box: 'Box' } as const;

/** Plain list of episode links (placeholder until phase 4). */
export function EpisodeList({ seriesId, episodes }: { seriesId: string; episodes: Episode[] }) {
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {episodes.map((e) => (
        <li key={e.id} className="border-b border-line">
          <Link to={episodePath(seriesId, e)} className="flex gap-3 py-2.5 no-underline hover:text-accent">
            <span className="label w-14 shrink-0 text-[11px] text-muted">
              {e.type === 'regular' ? e.number : typeLabel[e.type]}
            </span>
            <span>{e.title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
