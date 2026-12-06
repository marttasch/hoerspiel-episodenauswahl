import { ExternalLinkIcon } from '@/components/icons';
import { cn } from '@/lib/utils';

/**
 * Episode description in a scroll field that fills the remaining height of a
 * viewport-sized page (Zufall, Folge). Edges fade; key it per episode so the
 * scroll position resets. Renders nothing without text or link.
 */
export function Description({
  text,
  moreLink,
  className,
}: {
  text: string;
  /** External page, linked as "Mehr Infos" centred below the text. */
  moreLink?: string;
  className?: string;
}) {
  if (text.trim() === '' && !moreLink) return null;

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Beschreibung"
      className={cn(
        'min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 pt-3 pb-6 focus-visible:-outline-offset-2',
        'mask-[linear-gradient(to_bottom,transparent,black_12px,black_calc(100%-28px),transparent)]',
        className,
      )}
    >
      {text.trim() !== '' && (
        <p id="episode-description" className="m-0 animate-reveal text-[15px] leading-[1.6] text-soft">
          {text}
        </p>
      )}
      {moreLink && (
        <div className={cn('flex justify-center', text.trim() !== '' && 'mt-3')}>
          <a
            href={moreLink}
            target="_blank"
            rel="noopener noreferrer"
            className="label inline-flex h-9 items-center gap-1.5 px-2 text-[11px] whitespace-nowrap text-text underline decoration-edge underline-offset-4 hover:decoration-text"
          >
            Mehr Infos
            <ExternalLinkIcon width={12} height={12} />
            <span className="sr-only"> (offizielle Seite, neuer Tab)</span>
          </a>
        </div>
      )}
    </div>
  );
}
