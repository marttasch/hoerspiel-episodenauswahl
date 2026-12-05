import { Outlet, ScrollRestoration, useParams } from 'react-router';
import { getSeries } from '@/config/series';
import { useThemeEffect } from '@/hooks';
import { useAppStore } from '@/store/useAppStore';
import { Grain } from './Grain';
import { TabBar } from './TabBar';

/**
 * App frame: centred column (max 480 px), page content, bottom tab bar and
 * the film grain overlay. The series in the URL wins over the stored one so
 * links and accent colour are right on the very first render.
 */
export function AppShell() {
  const params = useParams();
  const storedSeries = useAppStore((s) => s.currentSeries);
  const seriesId = getSeries(params.series)?.id ?? storedSeries;
  useThemeEffect(seriesId);

  return (
    <>
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-bg text-text">
        <main className="flex flex-1 flex-col px-5 pt-[max(3.5rem,env(safe-area-inset-top))] pb-6">
          <Outlet />
        </main>
        <TabBar seriesId={seriesId} />
      </div>
      <Grain />
      {/* Back from an episode returns to the same spot in the grid. */}
      <ScrollRestoration />
    </>
  );
}
