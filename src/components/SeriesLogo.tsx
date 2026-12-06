import { useResolvedTheme } from '@/hooks';
import { cn } from '@/lib/utils';
import type { SeriesConfig } from '@/types';

/**
 * Series logo in the variant for the current theme, at most 180×44 px (page
 * headers). Series without a logo file get a wordmark: the name in Space
 * Grotesk, its symbol (e.g. "!!!") in the accent colour.
 */
export function SeriesLogo({ series, className }: { series: SeriesConfig; className?: string }) {
  const resolved = useResolvedTheme();
  if (!series.logo) return <Wordmark series={series} className={className} />;
  return (
    <img
      src={resolved === 'dark' ? series.logo.onDark : series.logo.onLight}
      alt={series.name}
      className={cn('h-auto max-h-11 w-auto max-w-[180px]', className)}
    />
  );
}

function Wordmark({ series, className }: { series: SeriesConfig; className?: string }) {
  const highlight = series.wordmarkHighlight ?? series.symbol;
  const at = series.name.toLowerCase().indexOf(highlight.toLowerCase());
  const parts =
    at < 0
      ? [series.name]
      : [series.name.slice(0, at), series.name.slice(at, at + highlight.length), series.name.slice(at + highlight.length)];
  return (
    <span
      role="img"
      aria-label={series.name}
      className={cn(
        'font-display text-[26px] leading-none font-bold tracking-[-0.03em] whitespace-nowrap text-text',
        className,
      )}
    >
      {parts.map((part, i) =>
        i === 1 ? (
          <span key={i} className="text-accent">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </span>
  );
}
