import { useResolvedTheme } from '@/hooks';
import { cn } from '@/lib/utils';
import type { SeriesConfig } from '@/types';

/** Series logo in the variant for the current theme, at most 180×44 px (page headers). */
export function SeriesLogo({ series, className }: { series: SeriesConfig; className?: string }) {
  const resolved = useResolvedTheme();
  return (
    <img
      src={resolved === 'dark' ? series.logo.onDark : series.logo.onLight}
      alt={series.name}
      className={cn('h-auto max-h-11 w-auto max-w-[180px]', className)}
    />
  );
}
