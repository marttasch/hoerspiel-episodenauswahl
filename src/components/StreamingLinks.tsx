import { useEffect, useRef, useState } from 'react';
import { PlatformIcon } from '@/components/icons/platforms';
import { cn } from '@/lib/utils';
import type { Episode, SeriesConfig, StreamingPlatform } from '@/types';

/** "Apple Music" → "Apple": the short label shown on the chips. */
function shortLabel(label: string): string {
  return label.split(' ')[0];
}

/** `true` while the scroll row has hidden chips to the right (shows the edge fade). */
function useMoreToTheRight() {
  const ref = useRef<HTMLUListElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    update();
    el.addEventListener('scroll', update, { passive: true });
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(update);
    observer?.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      observer?.disconnect();
    };
  }, []);
  return [ref, more] as const;
}

/**
 * Streaming chips (icon + short name) in one horizontally scrollable row,
 * series config order, only for platforms the episode has a link for. The
 * right edge fades while more chips are hidden.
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
  const [ref, more] = useMoreToTheRight();
  const links = (Object.keys(series.platforms) as StreamingPlatform[]).flatMap((platform) => {
    const href = episode.links[platform];
    const label = series.platforms[platform];
    return href && label ? [{ platform, href, label }] : [];
  });
  if (links.length === 0) return null;

  return (
    <ul
      ref={ref}
      aria-label="Anhören auf"
      className={cn(
        'm-0 flex list-none gap-2 overflow-x-auto overscroll-x-contain p-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        more && 'mask-[linear-gradient(to_right,black_calc(100%-40px),transparent)]',
        className,
      )}
    >
      {links.map(({ platform, href, label }) => (
        <li key={platform} className="flex shrink-0">
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Auf ${label} anhören (öffnet in neuem Tab)`}
            className="label flex h-9 items-center gap-1.5 rounded-md border border-edge bg-bg/40 px-3 text-[11px] tracking-[0.1em] text-text no-underline transition-colors hover:bg-accent-tint"
          >
            <PlatformIcon platform={platform} width={15} height={15} className="shrink-0" />
            {shortLabel(label)}
          </a>
        </li>
      ))}
    </ul>
  );
}
