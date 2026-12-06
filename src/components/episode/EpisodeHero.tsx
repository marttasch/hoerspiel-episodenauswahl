import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

/**
 * Top of an episode screen (Zufall, Folge): tilted cover with the giant
 * number beside it, then meta line and title. Sizes follow `--cover`
 * (see index.css), so both screens stay identical and shrink on short screens.
 */
export function EpisodeHero({
  cover,
  number,
  numberTestId,
  meta,
  title,
  pending = false,
}: {
  /** Cover image; omitted while nothing is shown yet (placeholder square). */
  cover?: { key: string; src: string; alt: string };
  /** Giant number next to the cover; omitted for specials and boxes. */
  number?: ReactNode;
  numberTestId?: string;
  /** Meta line above the title, e.g. date or `FOLGE 47 · 24.11.1989 · AB 8`. */
  meta: ReactNode;
  /** Content of the `h1` (include an sr-only prefix where needed). */
  title: ReactNode;
  /** Muted title while a pick is still being drawn. */
  pending?: boolean;
}) {
  const hasNumber = number !== undefined;
  const reducedMotion = useReducedMotion() ?? false;
  return (
    <>
      <div
        className={cn(
          'relative shrink-0',
          hasNumber ? 'h-[calc(var(--cover)+44px)]' : 'h-[calc(var(--cover)+28px)]',
        )}
      >
        {/* Placeholder until the first cover arrives. */}
        <div
          aria-hidden="true"
          className="absolute top-3 left-1 size-(--cover) -rotate-3 rounded-md bg-surface shadow-(--cover-shadow)"
        />
        {/* Cross-fade: the new cover fades in on top while the old one stays
            fully visible underneath, then the old one is dropped. */}
        <AnimatePresence initial={false}>
          {cover && <CoverImage key={cover.key} src={cover.src} alt={cover.alt} reducedMotion={reducedMotion} />}
        </AnimatePresence>
        {/* The number stays above the covers (they use z-index 0/1 for the cross-fade). */}
        {hasNumber && (
          <>
            <span
              aria-hidden="true"
              className="label absolute right-1 bottom-(--cover-number) z-[2] text-[11px] tracking-[0.2em] text-soft"
            >
              Folge
            </span>
            <span
              aria-hidden="true"
              data-testid={numberTestId}
              className="absolute right-0 bottom-0 z-[2] font-display text-(length:--cover-number) leading-none font-bold tracking-[-0.04em] tabular-nums"
            >
              {number}
            </span>
          </>
        )}
      </div>

      <div className="relative flex shrink-0 flex-col gap-1 px-1 pt-3">
        <div className="label text-xs text-muted">{meta}</div>
        <h1 className={cn('m-0 line-clamp-2 text-[26px] leading-[1.15] text-balance', pending && 'text-muted')}>
          {title}
        </h1>
      </div>
    </>
  );
}

const FADE = 0.45;

/**
 * One cover in the cross-fade: fades in on top once it has loaded; when
 * replaced it drops below the new one at once and disappears after the fade.
 */
function CoverImage({ src, alt, reducedMotion }: { src: string; alt: string; reducedMotion: boolean }) {
  const [loaded, setLoaded] = useState(false);
  const fade = reducedMotion ? 0 : FADE;
  return (
    <motion.img
      src={src}
      alt={alt}
      width={228}
      height={228}
      decoding="async"
      onLoad={() => setLoaded(true)}
      initial={{ opacity: 0, zIndex: 1 }}
      animate={{ opacity: loaded ? 1 : 0, zIndex: 1, transition: { duration: fade, ease: 'easeOut' } }}
      exit={{
        opacity: 0,
        zIndex: 0,
        transition: { opacity: { duration: 0, delay: fade }, zIndex: { duration: 0 } },
      }}
      className="absolute top-3 left-1 size-(--cover) -rotate-3 rounded-md object-cover shadow-(--cover-shadow)"
    />
  );
}
