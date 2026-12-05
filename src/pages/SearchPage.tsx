import { EpisodesState } from '@/components/EpisodesState';
import { EpisodeList } from '@/components/EpisodeList';
import { PageHeading } from '@/components/PageHeading';
import { useRouteSeries } from '@/hooks';

/** Suchen – placeholder until phase 4 (grid, search). */
export function SearchPage() {
  const series = useRouteSeries();
  return (
    <section className="flex flex-col gap-6">
      <PageHeading eyebrow={series.name}>Suchen</PageHeading>
      <EpisodesState seriesId={series.id}>
        {(episodes) => <EpisodeList seriesId={series.id} episodes={episodes} />}
      </EpisodesState>
    </section>
  );
}
