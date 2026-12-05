import { useOutletContext } from 'react-router';
import type { SeriesConfig } from '@/types';

/** The series of the surrounding `/:series` route (set by SeriesLayout). */
export function useRouteSeries(): SeriesConfig {
  return useOutletContext<SeriesConfig>();
}
