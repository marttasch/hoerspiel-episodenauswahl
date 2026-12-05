import type { ReactNode } from 'react';
import { useEpisodes } from '@/hooks';
import type { Episode } from '@/types';

/** Loads the series' episodes; renders loading/error states or `children(episodes)`. */
export function EpisodesState({
  seriesId,
  children,
}: {
  seriesId: string;
  children: (episodes: Episode[]) => ReactNode;
}) {
  const state = useEpisodes(seriesId);

  if (state.status === 'loading') {
    return (
      <p role="status" className="text-muted">
        Folgen werden geladen …
      </p>
    );
  }
  if (state.status === 'error') {
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <p className="m-0">Die Folgen konnten nicht geladen werden.</p>
        <button
          type="button"
          onClick={state.retry}
          className="label h-11 rounded-md border border-edge px-4 text-[11px]"
        >
          Erneut versuchen
        </button>
      </div>
    );
  }
  return <>{children(state.episodes)}</>;
}
