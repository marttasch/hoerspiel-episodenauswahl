import { Link } from 'react-router';
import { PageHeading } from '@/components/PageHeading';
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control';
import { seriesList } from '@/config/series';
import { useResolvedTheme } from '@/hooks';
import { useAppStore, type Theme } from '@/store/useAppStore';

const themeOptions: { value: Theme; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Hell' },
  { value: 'dark', label: 'Dunkel' },
];

/** Serien – placeholder series list (cards in phase 4) + Darstellung setting. */
export function SeriesPickerPage() {
  const currentSeries = useAppStore((s) => s.currentSeries);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const resolved = useResolvedTheme();

  return (
    <section className="flex flex-col gap-5">
      <PageHeading eyebrow={`${seriesList.length} Serien`}>Serien</PageHeading>

      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {seriesList.map((series) => {
          const active = series.id === currentSeries;
          return (
            <li key={series.id}>
              <Link
                to={`/${series.id}`}
                aria-current={active ? 'true' : undefined}
                className="flex items-center justify-between gap-3 rounded-md border border-edge px-4 py-3.5 no-underline"
                style={active ? { borderColor: series.accent[resolved] } : undefined}
              >
                <span className="flex flex-col gap-2">
                  <img
                    src={resolved === 'dark' ? series.logo.onDark : series.logo.onLight}
                    alt=""
                    className="h-8 w-auto self-start"
                  />
                  <span className="font-display text-[17px] font-semibold">{series.name}</span>
                </span>
                {active && (
                  <span
                    className="label rounded-[2px] px-2 py-[5px] text-[10px] font-bold text-on-accent"
                    style={{ backgroundColor: series.accent[resolved] }}
                  >
                    Aktiv
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-col gap-2.5 pt-1">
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
