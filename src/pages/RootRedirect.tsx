import { Navigate } from 'react-router';
import { useAppStore } from '@/store/useAppStore';

/** `/`: back to the last series, or the series picker on the first visit. */
export function RootRedirect() {
  const currentSeries = useAppStore((s) => s.currentSeries);
  return <Navigate to={currentSeries ? `/${currentSeries}` : '/serien'} replace />;
}
