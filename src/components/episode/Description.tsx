import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Episode description, cut to 8 lines with a "Mehr lesen" toggle. The toggle
 * only appears when the text really is longer (measured, follows resizes).
 */
export function Description({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || expanded || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setOverflows(el.scrollHeight > el.clientHeight + 1));
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, expanded]);

  if (text.trim() === '') return null;

  return (
    <div className="flex flex-col items-start gap-1">
      <p
        ref={ref}
        id="episode-description"
        className={cn('m-0 text-[15px] leading-[1.6] text-soft', !expanded && 'line-clamp-8')}
      >
        {text}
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
