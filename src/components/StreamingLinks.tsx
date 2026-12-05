import { cn } from '@/lib/utils';
import type { Episode, SeriesConfig, StreamingPlatform } from '@/types';

/** "Apple Music" → "Apple": the short label shown on the square buttons. */
function shortLabel(label: string): string {
  return label.split(' ')[0];
}

/**
 * Square streaming buttons in one joined row (series config order), only for
 * platforms the episode has a link for. More than four wrap into rows of three.
 */
export function StreamingLinks({
  series,
  episode,
  className,
}: {
  series: SeriesConfig;
  episode: Episode;
  className?: string;
}) {
  const links = (Object.keys(series.platforms) as StreamingPlatform[]).flatMap((platform) => {
    const href = episode.links[platform];
    const label = series.platforms[platform];
    return href && label ? [{ platform, href, label }] : [];
  });
  if (links.length === 0) return null;
  const columns = links.length <= 4 ? links.length : 3;

  return (
    <ul
      aria-label="Anhören auf"
      className={cn('m-0 grid list-none border-t border-l border-edge p-0', className)}
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {links.map(({ platform, href, label }) => (
        <li key={platform} className="flex border-r border-b border-edge">
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Auf ${label} anhören (öffnet in neuem Tab)`}
            className={cn(
              'label flex h-11 flex-1 items-center justify-center px-1 text-center text-text no-underline transition-colors hover:bg-accent-tint',
              // Long names like "Hörspielplayer" get tighter type to fit a third of the row.
              shortLabel(label).length > 10 ? 'text-[10px] tracking-[0.06em]' : 'text-[11px] tracking-[0.12em]',
            )}
          >
            {shortLabel(label)}
          </a>
        </li>
      ))}
    </ul>
  );
}
