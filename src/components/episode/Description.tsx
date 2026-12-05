import { useEffect, useRef, useState } from 'react';
import { ChevronRightIcon, ExternalLinkIcon } from '@/components/icons';
import { cn } from '@/lib/utils';

const clamp = { 8: 'line-clamp-8' } as const;

/**
 * Episode description, cut to 8 lines with a "Mehr lesen" toggle. The toggle
 * only appears when the text really is longer (measured, follows resizes).
 * `lines="all"` shows the whole text without a toggle (Zufall scrolls it).
 */
export function Description({
  text,
  lines = 8,
  moreLink,
  className,
}: {
  text: string;
  lines?: keyof typeof clamp | 'all';
  /** External page appended to the text as "Mehr Infos" (clamped with it). */
  moreLink?: string;
  className?: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || expanded || lines === 'all' || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setOverflows(el.scrollHeight > el.clientHeight + 1));
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, moreLink, expanded, lines]);

  if (text.trim() === '' && !moreLink) return null;

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <p
        ref={ref}
        id="episode-description"
        className={cn(
          'm-0 text-[15px] leading-[1.6] text-soft',
          !expanded && lines !== 'all' && clamp[lines],
          // Cut-off text fades out instead of ending in a hard line.
          !expanded && lines !== 'all' && overflows && 'mask-[linear-gradient(to_bottom,black_55%,transparent)]',
        )}
      >
        {text}
        {moreLink && (
          <>
            {text.trim() !== '' && ' '}
            <a
              href={moreLink}
              target="_blank"
              rel="noopener noreferrer"
              className="label ml-1.5 text-[11px] whitespace-nowrap text-text underline decoration-edge underline-offset-4 hover:decoration-text"
            >
              Mehr Infos
              <ExternalLinkIcon width={12} height={12} className="ml-1 inline-block align-[-1px]" />
              <span className="sr-only"> (offizielle Seite, neuer Tab)</span>
            </a>
          </>
        )}
      </p>
      {lines !== 'all' && (overflows || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-controls="episode-description"
          className="group label flex h-11 w-full items-center gap-3 text-[11px] text-soft transition-colors hover:text-text"
        >
          <span aria-hidden="true" className="h-px flex-1 bg-line" />
          <span className="flex items-center gap-1.5">
            {expanded ? 'Weniger anzeigen' : 'Mehr lesen'}
            <ChevronRightIcon
              width={14}
              height={14}
              className={cn('transition-transform duration-200', expanded ? '-rotate-90' : 'rotate-90')}
            />
          </span>
          <span aria-hidden="true" className="h-px flex-1 bg-line" />
        </button>
      )}
    </div>
  );
}
