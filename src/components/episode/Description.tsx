import { useEffect, useRef, useState } from 'react';
import { ExternalLinkIcon } from '@/components/icons';
import { cn } from '@/lib/utils';

const clamp = { 4: 'line-clamp-4', 8: 'line-clamp-8' } as const;

/**
 * Episode description, cut to 8 (or 4) lines with a "Mehr lesen" toggle. The toggle
 * only appears when the text really is longer (measured, follows resizes).
 */
export function Description({
  text,
  lines = 8,
  moreLink,
  className,
}: {
  text: string;
  lines?: keyof typeof clamp;
  /** External page appended to the text as "Mehr Infos" (clamped with it). */
  moreLink?: string;
  className?: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || expanded || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setOverflows(el.scrollHeight > el.clientHeight + 1));
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, moreLink, expanded]);

  if (text.trim() === '' && !moreLink) return null;

  return (
    <div className={cn('flex flex-col items-start gap-1', className)}>
      <p
        ref={ref}
        id="episode-description"
        className={cn('m-0 text-[15px] leading-[1.6] text-soft', !expanded && clamp[lines])}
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
      {(overflows || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-controls="episode-description"
          className="label -ml-2 h-11 px-2 text-[11px] text-accent"
        >
          {expanded ? 'Weniger anzeigen' : 'Mehr lesen'}
        </button>
      )}
    </div>
  );
}
