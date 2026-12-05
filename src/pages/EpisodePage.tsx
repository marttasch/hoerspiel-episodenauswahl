import { Link, useParams } from 'react-router';
import { EpisodesState } from '@/components/EpisodesState';
import { resolveEpisode } from '@/data/episodeRoutes';
import { formatDate } from '@/lib/format';
import { selectFavorites, useAppStore } from '@/store/useAppStore';
import type { Episode, SeriesConfig } from '@/types';
import { NotFoundPage } from './NotFoundPage';
import { useRouteSeries } from '@/hooks';

/** Folge – placeholder until phase 4. */
export function EpisodePage() {
  const series = useRouteSeries();
  const params = useParams();
  return (
    <EpisodesState seriesId={series.id}>
      {(episodes) => {
        const episode = resolveEpisode(episodes, series.id, params);
        if (!episode) return <NotFoundPage message="Diese Folge gibt es nicht." />;
        return <EpisodeDetails series={series} episode={episode} />;
      }}
    </EpisodesState>
  );
}

function EpisodeDetails({ series, episode }: { series: SeriesConfig; episode: Episode }) {
  const isFavorite = useAppStore(selectFavorites(series.id)).includes(episode.id);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const eyebrow =
    episode.type === 'regular' ? `Folge ${episode.number}` : episode.type === 'box' ? 'Box' : 'Special';

  return (
    <article className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <span className="label text-xs text-muted">
          {eyebrow} · {formatDate(episode.date)}
        </span>
        <h1 className="m-0 text-[32px] leading-[1.1]">{episode.title}</h1>
      </div>
      <button
        type="button"
        aria-pressed={isFavorite}
        onClick={() => toggleFavorite(series.id, episode.id)}
        className="label h-11 self-start rounded-md border border-edge px-4 text-[11px]"
      >
        {isFavorite ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'}
      </button>
      <p className="m-0 leading-relaxed text-soft">{episode.description}</p>
      <Link to={`/${series.id}/suchen`} className="label text-[11px] text-accent">
        Alle Folgen
      </Link>
    </article>
  );
}
