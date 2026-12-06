import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { Description } from '@/components/episode/Description';
import { ShareButton } from '@/components/episode/ShareButton';
import { EpisodesState } from '@/components/EpisodesState';
import { FavoriteButton } from '@/components/FavoriteButton';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { StreamingLinks } from '@/components/StreamingLinks';
import { SymbolBackdrop } from '@/components/SymbolBackdrop';
import { episodePath, neighbourEpisodes, resolveEpisode } from '@/data/episodeRoutes';
import { useRouteSeries } from '@/hooks';
import { displayTitle, episodeLabel, formatDate } from '@/lib/format';
import { cameFromFavorites } from '@/lib/navState';
import { glassButton } from '@/lib/styles';
import type { Episode, SeriesConfig } from '@/types';
import { NotFoundPage } from './NotFoundPage';

/** Folge: one episode with cover, details, streaming links and favourite toggle. */
export function EpisodePage() {
  const series = useRouteSeries();
  const params = useParams();
  return (
    <EpisodesState seriesId={series.id}>
      {(episodes) => {
        const episode = resolveEpisode(episodes, series.id, params);
        if (!episode) return <NotFoundPage message="Diese Folge gibt es nicht." />;
        return <EpisodeDetails series={series} episodes={episodes} episode={episode} />;
      }}
    </EpisodesState>
  );
}

/** `FOLGE 47 · 24.11.1989 · AB 8` (age left out when unknown). */
function metaLine(episode: Episode): string {
  return [episodeLabel(episode), formatDate(episode.date), episode.age != null ? `ab ${episode.age}` : null]
    .filter(Boolean)
    .join(' · ');
}

function EpisodeDetails({
  series,
  episodes,
  episode,
}: {
  series: SeriesConfig;
  episodes: Episode[];
  episode: Episode;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { previous, next } = neighbourEpisodes(episodes, episode);
  const cover = `${series.assetBase}${episode.cover}`;
  const title = displayTitle(episode.title);
  const isRegular = episode.type === 'regular';

  // Opened inside the app: go back (keeps the search and scroll position).
  // Without in-app history: open the list it came from (Favoriten), else Suchen.
  const back = () => {
    if (location.key !== 'default') void navigate(-1);
    else void navigate(`/${series.id}/${cameFromFavorites(location.state) ? 'favoriten' : 'suchen'}`);
  };

  return (
    <>
      {/* Same background as Zufall: the series symbol, against the app column. */}
      <SymbolBackdrop symbol={series.symbol} />
      {/* Pinned to the top and filling <main>: the header sits right below the
          status bar (cancels <main>'s top padding), the description gets the
          remaining height and scrolls inside, the nav row sits on the tab bar
          (cancels <main>'s bottom padding). */}
      <article className="relative -mt-(--page-top) -mb-6 flex min-h-0 flex-1 flex-col overflow-hidden pt-[max(0.5rem,env(safe-area-inset-top))]">
        <div className="relative flex h-12 shrink-0 items-center gap-2">
          <button type="button" onClick={back} aria-label="Zurück" className={glassButton}>
            <ChevronLeftIcon width={22} height={22} />
          </button>
          <span className="flex-1" />
          <ShareButton title={`${series.name} – ${episodeLabel(episode)}: ${title}`} />
          <FavoriteButton seriesId={series.id} episodeId={episode.id} />
        </div>

        {/* Tilted cover + giant number, as on Zufall. */}
        <div className={isRegular ? 'relative h-[calc(var(--cover)+62px)] shrink-0' : 'relative h-[calc(var(--cover)+32px)] shrink-0'}>
          <img
            key={episode.id}
            src={cover}
            alt={`Cover: ${title}`}
            width={228}
            height={228}
            decoding="async"
            className="absolute top-4 left-1 size-(--cover) -rotate-3 animate-reveal rounded-md bg-surface object-cover shadow-(--cover-shadow)"
          />
          {isRegular && (
            <>
              <span
                aria-hidden="true"
                className="label absolute right-1 bottom-(--cover-number) text-[11px] tracking-[0.2em] text-soft"
              >
                Folge
              </span>
              <span
                aria-hidden="true"
                className="absolute right-0 bottom-0 font-display text-(length:--cover-number) leading-none font-bold tracking-[-0.04em] tabular-nums"
              >
                {episode.number}
              </span>
            </>
          )}
        </div>

        <div className="relative flex shrink-0 flex-col gap-1.5 px-1 pt-5">
          <div className="label text-xs text-muted">{metaLine(episode)}</div>
          <h1 className="m-0 text-[32px] leading-[1.1] text-balance">
            <span className="sr-only">{episodeLabel(episode)}: </span>
            {title}
          </h1>
        </div>

        <StreamingLinks series={series} episode={episode} className="relative mx-1 mt-4 shrink-0" />

        <Description key={episode.id} text={episode.description} className="relative mt-4" />

        {/* Sticky in case a very short screen makes <main> scroll. */}
        <nav
          aria-label="Weitere Folgen"
          className="sticky bottom-0 z-[5] -mx-5 mt-auto shrink-0 grid grid-cols-[1fr_auto_1fr] items-center border-t border-line bg-glass px-6 py-1 backdrop-blur-md"
        >
          {previous ? (
            <Link
              to={episodePath(series.id, previous)}
              state={location.state}
              aria-label={`Vorherige: ${episodeLabel(previous)}`}
              className="label -ml-2 flex h-11 items-center gap-1 justify-self-start px-2 text-[11px] text-muted no-underline hover:text-text"
            >
              <ChevronLeftIcon width={16} height={16} />
              {episodeLabel(previous)}
            </Link>
          ) : (
            <span />
          )}
          {episode.pageLink ? (
            <a
              href={episode.pageLink}
              target="_blank"
              rel="noopener noreferrer"
              className="label flex h-11 items-center px-2 text-[11px] text-muted underline underline-offset-4 hover:text-text"
            >
              Offizielle Seite
            </a>
          ) : (
            <span />
          )}
          {next ? (
            <Link
              to={episodePath(series.id, next)}
              state={location.state}
              aria-label={`Nächste: ${episodeLabel(next)}`}
              className="label -mr-2 flex h-11 items-center gap-1 justify-self-end px-2 text-[11px] text-muted no-underline hover:text-text"
            >
              {episodeLabel(next)}
              <ChevronRightIcon width={16} height={16} />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </article>
    </>
  );
}
