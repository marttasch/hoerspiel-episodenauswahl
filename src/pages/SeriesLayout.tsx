import { useEffect } from 'react';
import { Outlet, useParams } from 'react-router';
import { getSeries } from '@/config/series';
import { useAppStore } from '@/store/useAppStore';
import { NotFoundPage } from './NotFoundPage';

/** `/:series/*`: validates the series and makes it the current one. */
export function SeriesLayout() {
  const { series: seriesId } = useParams();
  const series = getSeries(seriesId);
  const setCurrentSeries = useAppStore((s) => s.setCurrentSeries);

  useEffect(() => {
    if (series) setCurrentSeries(series.id);
  }, [series, setCurrentSeries]);

  if (!series) return <NotFoundPage message="Diese Serie gibt es nicht." />;
  return <Outlet context={series} />;
}

