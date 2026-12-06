import { act, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ddf } from '@/config/series/ddf';
import { ddfKids } from '@/config/series/ddfKids';
import { routes } from '@/router';
import { useAppStore } from '@/store/useAppStore';
import { jsonResponse, loadSeriesFile } from '@/test/fixtures';
import { resetStore } from '@/test/resetStore';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

describe('routes', () => {
  beforeEach(() => {
    resetStore();
    const files: Record<string, unknown> = {
      [ddf.dataUrl]: loadSeriesFile('ddf'),
      [ddfKids.dataUrl]: loadSeriesFile('ddf-kids'),
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => (url in files ? jsonResponse(files[url]) : jsonResponse({}, 404))),
    );
  });

  it('sends first-time visitors from / to the series picker', async () => {
    const router = renderAt('/');
    expect(await screen.findByRole('heading', { name: 'Serien' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/serien');
    expect(screen.getByRole('radiogroup', { name: 'Darstellung' })).toBeInTheDocument();
    // No series chosen yet: no tab bar with tabs that can't be used.
    expect(screen.queryByRole('navigation', { name: 'Hauptnavigation' })).not.toBeInTheDocument();
  });

  it('shows the tab bar on /serien once a series was chosen', async () => {
    useAppStore.getState().setCurrentSeries('ddf');
    renderAt('/serien');
    await screen.findByRole('heading', { name: 'Serien' });
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' });
    expect(nav.querySelector('[aria-current="page"]')).toHaveTextContent('Serien');
  });

  it('sends returning visitors from / to their series', async () => {
    useAppStore.getState().setCurrentSeries('ddf-kids');
    const router = renderAt('/');
    expect(await screen.findByRole('button', { name: 'Suchlauf starten' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/ddf-kids');
  });

  it('shows /ddf/folge/47 and makes ddf the current series', async () => {
    useAppStore.getState().setCurrentSeries('ddf-kids');
    renderAt('/ddf/folge/47');
    expect(
      await screen.findByRole('heading', { name: /^Folge 47:\s*… und der giftige Gockel$/ }),
    ).toBeInTheDocument();
    expect(useAppStore.getState().currentSeries).toBe('ddf');
  });

  it('shows specials by slug', async () => {
    renderAt('/ddf/special/das-dorf-der-teufel');
    expect(await screen.findByText(/^Special ·/)).toBeInTheDocument();
  });

  it('shows "nicht gefunden" for unknown series and episodes', async () => {
    renderAt('/benjamin-bluemchen');
    expect(await screen.findByRole('heading', { name: 'Nicht gefunden' })).toBeInTheDocument();
    expect(useAppStore.getState().currentSeries).toBeNull();
  });

  it('shows "nicht gefunden" for unknown episodes', async () => {
    renderAt('/ddf/folge/9999');
    expect(await screen.findByRole('heading', { name: 'Nicht gefunden' })).toBeInTheDocument();
  });

  it('marks the active tab and links tabs to the current series', async () => {
    renderAt('/ddf/suchen');
    await screen.findByRole('heading', { name: 'Suchen' });
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' });
    expect(nav.querySelector('[aria-current="page"]')).toHaveTextContent('Suchen');
    expect(screen.getByRole('link', { name: 'Suchlauf' })).toHaveAttribute('href', '/ddf');
    expect(screen.getByRole('link', { name: 'Favoriten' })).toHaveAttribute('href', '/ddf/favoriten');
    expect(screen.getByRole('link', { name: 'Serien' })).toHaveAttribute('href', '/serien');
  });

  it('marks Suchen on episode pages opened directly', async () => {
    renderAt('/ddf/folge/47');
    await screen.findByRole('heading', { level: 1, name: /^Folge 47:/ });
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' });
    expect(nav.querySelector('[aria-current="page"]')).toHaveTextContent('Suchen');
  });

  it('toggles a favourite from the episode page', async () => {
    renderAt('/ddf/folge/47');
    const button = await screen.findByRole('button', { name: 'Zu Favoriten hinzufügen' });
    await act(async () => button.click());
    expect(useAppStore.getState().favorites).toEqual({ ddf: ['ddf-047'] });
  });
});
