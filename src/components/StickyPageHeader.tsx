import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** `true` once the element at `ref` has scrolled out of view (sticky header is stuck). */
function useScrolledPast() {
  const ref = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setPast(!entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, past] as const;
}

/**
 * Header of a list page (Suchen, Favoriten), pinned from the start. Put it
 * first in a page that cancels <main>'s top padding (`-mt-(--page-top)`): it
 * covers that padding itself, so nothing scrolls visibly above or behind it,
 * and its content sits at --page-top like on every other page. A hairline
 * shows once content scrolls under it.
 */
export function StickyPageHeader({ children }: { children: ReactNode }) {
  const [sentinelRef, stuck] = useScrolledPast();
  return (
    <>
      {/* 1px at the very top: scrolled out as soon as content moves under the header. */}
      <div ref={sentinelRef} aria-hidden="true" className="h-px" />
      {/* Sticky offsets count from inside <main>'s padding, hence the negative top. */}
      <div
        className={cn(
          'sticky -top-(--page-top) z-10 -mx-5 -mt-px flex flex-col gap-4 border-b bg-bg px-5 pt-(--page-top) pb-4 transition-colors',
          stuck ? 'border-line' : 'border-transparent',
        )}
      >
        {children}
      </div>
    </>
  );
}
