import type { RouteObject } from 'react-router';
import { AppShell } from '@/components/layout';
import { EpisodePage } from '@/pages/EpisodePage';
import { FavoritesPage } from '@/pages/FavoritesPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { RandomPage } from '@/pages/RandomPage';
import { RootRedirect } from '@/pages/RootRedirect';
import { SearchPage } from '@/pages/SearchPage';
import { SeriesLayout } from '@/pages/SeriesLayout';
import { SeriesPickerPage } from '@/pages/SeriesPickerPage';

/**
 * Route table:
 *   /                          → last series, or /serien on the first visit
 *   /serien                    → series picker + Darstellung
 *   /:series                   → Zufall
 *   /:series/suchen            → Suchen
 *   /:series/favoriten         → Favoriten
 *   /:series/folge/:number     → regular episode by number
 *   /:series/special/:slug     → special or box by slug
 */
export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { index: true, element: <RootRedirect /> },
      { path: 'serien', element: <SeriesPickerPage /> },
      {
        path: ':series',
        element: <SeriesLayout />,
        children: [
          { index: true, element: <RandomPage /> },
          { path: 'suchen', element: <SearchPage /> },
          { path: 'favoriten', element: <FavoritesPage /> },
          { path: 'folge/:number', element: <EpisodePage /> },
          { path: 'special/:slug', element: <EpisodePage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
