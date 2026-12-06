import { cn } from '@/lib/utils';
import type { Episode, SeriesConfig, StreamingPlatform } from '@/types';

/**
 * "Apple Music" → "Apple": the short label shown on the square buttons.
 * "Hörspielplayer" gets a soft hyphen so it can break in a narrow cell.
 */
function shortLabel(label: string): string {
  return label.split(' ')[0].replace(/^Hörspiel(?=\S)/, 'Hörspiel\u00AD');
}

/**
 * Square streaming buttons in one joined row (series config order), only for
 * platforms the episode has a link for. Always a single row, so the page
 * keeps its height for the description; five or more get tighter type.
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
  const tight = links.length > 4;

  return (
    <ul
      aria-label="Anhören auf"
      className={cn('m-0 grid list-none border-t border-l border-edge p-0', className)}
      style={{ gridTemplateColumns: `repeat(${links.length}, minmax(0, 1fr))` }}
    >
      {links.map(({ platform, href, label }) => (
        <li key={platform} className="flex border-r border-b border-edge">
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Auf ${label} anhören (öffnet in neuem Tab)`}
            className={cn(
              'label flex h-11 min-w-0 flex-1 items-center justify-center px-0.5 text-center leading-tight text-text no-underline hyphens-manual transition-colors hover:bg-accent-tint',
              tight ? 'text-[10px] tracking-[0.04em]' : 'text-[11px] tracking-[0.12em]',
            )}
          >
            {shortLabel(label)}
          </a>
        </li>
      ))}
    </ul>
  );
}
