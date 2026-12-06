import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { CloseIcon, SearchIcon, SortIcon } from '@/components/icons';
import { EpisodesState } from '@/components/EpisodesState';
import { PageHeading } from '@/components/PageHeading';
import { SeriesLogo } from '@/components/SeriesLogo';
import { EpisodeGrid } from '@/components/search/EpisodeGrid';
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control';
import {
  parseSortOrder,
  parseTypeFilter,
  queryTokens,
  searchEpisodes,
  type SortOrder,
  type TypeFilter,
} from '@/data/search';
import { useRouteSeries } from '@/hooks';
import { cn } from '@/lib/utils';
import type { Episode, SeriesConfig } from '@/types';

const typeOptions: { value: TypeFilter; label: string }[] = [
  { value: 'alle', label: 'Alle' },
  { value: 'folgen', label: 'Folgen' },
  { value: 'specials', label: 'Specials' },
];

const sortLabel: Record<SortOrder, string> = { neu: 'Neueste zuerst', alt: 'Älteste zuerst' };

/**
 * Suchen: search field (title, number, year), type filter, sort order and a
 * cover grid. The state lives in the URL (`?q=&typ=&sort=`), so going back
 * from an episode restores the search.
 */
export function SearchPage() {
  const series = useRouteSeries();
  // Keyed per series: a search never carries over to another series.
  return <SearchView key={series.id} series={series} />;
}

/** `true` once the element at `ref` has scrolled out of view (sticky header is stuck). */
function useScrolledPast() {
  const ref = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setPast(!entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, past] as const;
}

function SearchView({ series }: { series: SeriesConfig }) {
  const [params, setParams] = useSearchParams();
  const type = parseTypeFilter(params.get('typ'));
  const sort = parseSortOrder(params.get('sort'));
  // The field keeps its own state so typing never waits for a navigation.
  const [query, setQuery] = useState(() => params.get('q') ?? '');
  const [sentinelRef, stuck] = useScrolledPast();

  /** Write one value to the URL; defaults are left out. Replaces the entry, keeps the scroll. */
  const update = (key: string, value: string, fallback: string) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === fallback) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  };

  const changeQuery = (value: string) => {
    setQuery(value);
    update('q', value.trim() === '' ? '' : value, '');
  };

  const reset = () => {
    setQuery('');
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('q');
        next.delete('typ');
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  };

  // Enter closes the on-screen keyboard; results are already live.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur();
  };

  return (
    // Starts at the very top of <main> (cancels its top padding).
    <section className="-mt-(--page-top) flex flex-col">
      {/* 1px at the very top: scrolled out as soon as the grid moves under the
          header, which then shows its hairline. */}
      <div ref={sentinelRef} aria-hidden="true" className="h-px" />
      {/* Pinned from the start: covers <main>'s top padding too, so nothing
          scrolls visibly above or behind it; the heading sits at the same
          height as on Favoriten (--page-top). Sticky offsets count from inside
          <main>'s padding, hence the negative top. */}
      <div
        className={cn(
          'sticky -top-(--page-top) z-10 -mx-5 -mt-px flex flex-col gap-4 border-b bg-bg px-5 pt-(--page-top) pb-4 transition-colors',
          stuck ? 'border-line' : 'border-transparent',
        )}
      >
        <PageHeading eyebrow={<SeriesLogo series={series} />}>Suchen</PageHeading>
        <form role="search" onSubmit={submit} className="relative">
          <SearchIcon
            width={18}
            height={18}
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => changeQuery(e.target.value)}
            placeholder="Titel, Nummer oder Jahr"
            aria-label="Folgen durchsuchen"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
            className="h-12 w-full appearance-none rounded-md border border-edge bg-surface pr-12 pl-11 text-[15px] text-text placeholder:text-muted focus-visible:outline-offset-0 [&::-webkit-search-cancel-button]:hidden"
          />
          {query !== '' && (
            <button
              type="button"
              onClick={() => changeQuery('')}
              aria-label="Suche leeren"
              className="absolute top-0 right-0 flex size-12 items-center justify-center text-muted hover:text-text"
            >
              <CloseIcon width={18} height={18} />
            </button>
          )}
        </form>
      </div>

      <EpisodesState seriesId={series.id}>
        {(episodes) => (
          <SearchResults
            series={series}
            episodes={episodes}
            query={query}
            type={type}
            sort={sort}
            onTypeChange={(value) => update('typ', value, 'alle')}
            onSortToggle={() => update('sort', sort === 'neu' ? 'alt' : 'neu', 'neu')}
            onReset={reset}
          />
        )}
      </EpisodesState>
    </section>
  );
}

function SearchResults({
  series,
  episodes,
  query,
  type,
  sort,
  onTypeChange,
  onSortToggle,
  onReset,
}: {
  series: SeriesConfig;
  episodes: Episode[];
  query: string;
  type: TypeFilter;
  sort: SortOrder;
  onTypeChange: (value: string) => void;
  onSortToggle: () => void;
  onReset: () => void;
}) {
  const hasSpecials = episodes.some((e) => e.type !== 'regular');
  const results = searchEpisodes(episodes, { query, type, sort });
  const filtering = queryTokens(query).length > 0 || type !== 'alle';

  return (
    <div className="flex flex-col gap-4 pt-1">
      {hasSpecials && (
        <SegmentedControl value={type} onValueChange={onTypeChange} aria-label="Art">
          {typeOptions.map((option) => (
            <SegmentedControlItem key={option.value} value={option.value}>
              {option.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      )}

      <div className="flex items-center justify-between gap-3">
        <p aria-live="polite" className="label m-0 text-[11px] text-muted">
          {filtering ? `${results.length} Treffer` : `${results.length} Folgen`}
        </p>
        <button
          type="button"
          onClick={onSortToggle}
          aria-label={`Sortierung: ${sortLabel[sort]}`}
          className="label -mr-2 flex h-11 items-center gap-2 px-2 text-[11px] text-soft hover:text-text"
        >
          {sortLabel[sort]}
          <SortIcon width={16} height={16} />
        </button>
      </div>

      {results.length > 0 ? (
        <EpisodeGrid series={series} episodes={results} />
      ) : (
        <div className="flex flex-col items-start gap-3 pt-2">
          <p className="m-0 text-muted">Keine Folgen gefunden.</p>
          <button
            type="button"
            onClick={onReset}
            className="label h-11 rounded-md border border-edge px-4 text-[11px]"
          >
            Suche zurücksetzen
          </button>
        </div>
      )}
    </div>
  );
}
