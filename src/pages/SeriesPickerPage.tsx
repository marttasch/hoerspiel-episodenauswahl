import { PageHeading } from '@/components/PageHeading';
import { SeriesCard } from '@/components/series/SeriesCard';
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control';
import { seriesGroups, seriesList } from '@/config/series';
import { useResolvedTheme } from '@/hooks';
import { useAppStore, type Theme } from '@/store/useAppStore';

const themeOptions: { value: Theme; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Hell' },
  { value: 'dark', label: 'Dunkel' },
];

/** Serien: poster cards per series, grouped (Klassiker, Kids), "Darstellung" setting at the bottom. */
export function SeriesPickerPage() {
  const currentSeries = useAppStore((s) => s.currentSeries);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const resolved = useResolvedTheme();

  return (
    <section className="flex flex-1 flex-col gap-6">
      <PageHeading eyebrow={`${seriesList.length} Serien`}>Serien</PageHeading>

      {/* One section per group (Klassiker, Kids); empty groups are left out. */}
      {seriesGroups.map((group) => {
        const members = seriesList.filter((s) => s.group === group.id);
        if (members.length === 0) return null;
        const labelId = `gruppe-${group.id}`;
        return (
          <div key={group.id} className="flex flex-col gap-3">
            {/* Group heading: bold label, accent tick, hairline to the edge. */}
            <div className="flex items-center gap-3 pt-2">
              <span aria-hidden="true" className="h-5 w-1 shrink-0 rounded-full bg-accent" />
              <h2 id={labelId} className="label m-0 text-[15px] tracking-[0.18em] text-text">
                {group.label}
              </h2>
              <span aria-hidden="true" className="h-px flex-1 bg-line" />
            </div>
            <ul aria-labelledby={labelId} className="m-0 flex list-none flex-col gap-4 p-0">
              {members.map((series) => (
                <li key={series.id}>
                  <SeriesCard series={series} active={series.id === currentSeries} theme={resolved} />
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      <div className="mt-auto flex flex-col gap-3 border-t border-line pt-5">
        <span id="darstellung-label" className="label text-[11px] tracking-[0.2em] text-muted">
          Darstellung
        </span>
        <SegmentedControl
          aria-labelledby="darstellung-label"
          value={theme}
          onValueChange={(value) => setTheme(value as Theme)}
        >
          {themeOptions.map((o) => (
            <SegmentedControlItem key={o.value} value={o.value}>
              {o.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
    </section>
  );
}
