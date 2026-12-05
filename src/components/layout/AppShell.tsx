import { useEffect, useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigationType, useParams } from 'react-router';
import { getSeries } from '@/config/series';
import { useThemeEffect } from '@/hooks';
import { useAppStore } from '@/store/useAppStore';
import { Grain } from './Grain';
import { TabBar } from './TabBar';

/** Scroll positions of <main> per history entry, for back/forward. */
const scrollPositions = new Map<string, number>();

/**
 * Scroll handling for <main>, the app's only scroll container (React Router's
 * <ScrollRestoration> only handles the window): back/forward restores the
 * entry's position, a new page starts at the top, a replaced entry (search
 * params on Suchen) keeps the position.
 */
function useMainScroll() {
  const ref = useRef<HTMLElement>(null);
  const location = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    const main = ref.current;
    if (!main) return;
    if (navigationType === 'POP') main.scrollTop = scrollPositions.get(location.key) ?? 0;
    else if (navigationType === 'PUSH') main.scrollTop = 0;
  }, [location.key, navigationType]);

  useEffect(() => {
    const main = ref.current;
    if (!main) return;
    const save = () => scrollPositions.set(location.key, main.scrollTop);
    main.addEventListener('scroll', save, { passive: true });
    return () => main.removeEventListener('scroll', save);
  }, [location.key]);

  return ref;
}

/**
 * App frame: a centred column (max 480 px) exactly as tall as the viewport.
 * Only <main> scrolls; the bottom tab bar stays put. The tab bar is hidden
 * until a series is chosen. The series in the URL wins over the stored one so
 * links and accent colour are right on the very first render.
 */
export function AppShell() {
  const params = useParams();
  const storedSeries = useAppStore((s) => s.currentSeries);
  const seriesId = getSeries(params.series)?.id ?? storedSeries;
  useThemeEffect(seriesId);
  const mainRef = useMainScroll();

  return (
    <>
      <div className="relative mx-auto flex h-dvh w-full max-w-[480px] flex-col overflow-hidden bg-bg text-text">
        <main
          ref={mainRef}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 pt-(--page-top) pb-6"
        >
          <Outlet />
        </main>
        {seriesId && <TabBar seriesId={seriesId} />}
      </div>
      <Grain />
    </>
  );
}
