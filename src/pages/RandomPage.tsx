import { Link } from 'react-router';
import { EpisodesState } from '@/components/EpisodesState';
import { PageHeading } from '@/components/PageHeading';
import { episodePath } from '@/data/episodeRoutes';
import { pickRandomEpisode, randomCandidates } from '@/data/random';
import { useAppStore } from '@/store/useAppStore';
import type { Episode, SeriesConfig } from '@/types';
import { useRouteSeries } from '@/hooks';

/** Zufall – placeholder until phase 4 (dial animation). */
export function RandomPage() {
  const series = useRouteSeries();
  return (
    <section className="flex flex-col gap-6">
      <PageHeading eyebrow={series.name}>Zufall</PageHeading>
      <EpisodesState seriesId={series.id}>
        {(episodes) => <RandomPick series={series} episodes={episodes} />}
      </EpisodesState>
    </section>
  );
}

function RandomPick({ series, episodes }: { series: SeriesConfig; episodes: Episode[] }) {
  const pickedId = useAppStore((s) => s.picked[series.id]);
  const setPicked = useAppStore((s) => s.setPicked);
  const picked = episodes.find((e) => e.id === pickedId);

  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 text-soft">
        {episodes.length} Einträge, davon {randomCandidates(episodes).length} Folgen im Zufallstopf.
      </p>
      <button
        type="button"
        onClick={() => setPicked(series.id, pickRandomEpisode(episodes)?.id)}
        className="label flex h-13 items-center justify-between rounded-md bg-accent px-[18px] text-sm font-bold text-on-accent"
      >
        Zufällige Folge
      </button>
      {picked && (
        <Link to={episodePath(series.id, picked)} className="text-lg text-text">
          Folge {picked.number}: {picked.title}
        </Link>
      )}
    </div>
  );
}
