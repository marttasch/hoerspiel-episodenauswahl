import { EpisodesState } from '@/components/EpisodesState';
import { EpisodeList } from '@/components/EpisodeList';
import { PageHeading } from '@/components/PageHeading';
import { selectFavorites, useAppStore } from '@/store/useAppStore';
import { useRouteSeries } from '@/hooks';

/** Favoriten – placeholder until phase 4. */
export function FavoritesPage() {
  const series = useRouteSeries();
  const favoriteIds = useAppStore(selectFavorites(series.id));

  return (
    <section className="flex flex-col gap-6">
      <PageHeading eyebrow={`${favoriteIds.length} gemerkt`}>Favoriten</PageHeading>
      <EpisodesState seriesId={series.id}>
        {(episodes) => {
          const favorites = episodes.filter((e) => favoriteIds.includes(e.id));
          return favorites.length > 0 ? (
            <EpisodeList seriesId={series.id} episodes={favorites} />
          ) : (
            <p className="m-0 text-muted">Noch keine Favoriten.</p>
          );
        }}
      </EpisodesState>
    </section>
  );
}
