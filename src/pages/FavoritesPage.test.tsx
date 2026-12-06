import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ddf } from '@/config/series/ddf';
import { ddfKids } from '@/config/series/ddfKids';
import { routes } from '@/router';
import { selectFavorites, useAppStore } from '@/store/useAppStore';
import { jsonResponse, loadSeriesFile } from '@/test/fixtures';
import { resetStore } from '@/test/resetStore';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

/** Text of each favourite row's link without the decorative description, top to bottom. */
async function rows() {
  const list = await screen.findByRole('list');
  return within(list)
    .getAllByRole('listitem')
    .map((item) => {
      const link = within(item).getByRole('link').cloneNode(true) as HTMLElement;
      link.querySelectorAll('[aria-hidden="true"]').forEach((el) => el.remove());
      return link.textContent;
    });
}

const favorites = () => selectFavorites('ddf')(useAppStore.getState());

describe('FavoritesPage', () => {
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

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows a hint and ways to find episodes when empty', async () => {
    renderAt('/ddf/favoriten');
    expect(await screen.findByText(/Tippe auf das Herz/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Zum Suchlauf' })).toHaveAttribute('href', '/ddf');
    expect(screen.getByRole('link', { name: 'Folgen durchsuchen' })).toHaveAttribute('href', '/ddf/suchen');
  });

  it('lists favourites last added first, with number and year, linking to the episode', async () => {
    const { toggleFavorite } = useAppStore.getState();
    toggleFavorite('ddf', 'ddf-001');
    toggleFavorite('ddf', 'ddf-047');
    toggleFavorite('ddf', 'ddf-gone'); // no longer in the data: skipped
    renderAt('/ddf/favoriten');
    expect(await rows()).toEqual([
      'Folge 47 · 1989… und der giftige Gockel',
      'Folge 1 · 1979… und der Super-Papagei',
    ]);
    expect(screen.getByText('2 Folgen')).toBeInTheDocument();
    // Short description under the title, hidden from the link's name.
    expect(screen.getByText(/^"Millionen werden sterben!"/)).toHaveAttribute('aria-hidden', 'true');
    expect(within(screen.getByRole('list')).getAllByRole('link')[0]).toHaveAttribute('href', '/ddf/folge/47');
  });

  it('removes a favourite and can undo it at the same position', async () => {
    const { toggleFavorite } = useAppStore.getState();
    toggleFavorite('ddf', 'ddf-001');
    toggleFavorite('ddf', 'ddf-047');
    toggleFavorite('ddf', 'ddf-100');
    renderAt('/ddf/favoriten');
    await rows();

    await userEvent.click(screen.getByRole('button', { name: 'Folge 47 aus Favoriten entfernen' }));
    expect(favorites()).toEqual(['ddf-001', 'ddf-100']);
    // The row fades out before it leaves the list.
    await waitFor(async () => expect(await rows()).toHaveLength(2));
    expect(screen.getByRole('status')).toHaveTextContent('Folge 47 entfernt');

    await userEvent.click(screen.getByRole('button', { name: 'Rückgängig' }));
    expect(favorites()).toEqual(['ddf-001', 'ddf-047', 'ddf-100']);
    expect(await rows()).toEqual([
      'Folge 100 · 2001Toteninsel',
      'Folge 47 · 1989… und der giftige Gockel',
      'Folge 1 · 1979… und der Super-Papagei',
    ]);
    expect(screen.queryByRole('button', { name: 'Rückgängig' })).toBeNull();
  });

  it('hides the undo bar after a few seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    useAppStore.getState().toggleFavorite('ddf', 'ddf-047');
    renderAt('/ddf/favoriten');
    await rows();
    await act(async () => screen.getByRole('button', { name: 'Folge 47 aus Favoriten entfernen' }).click());
    expect(screen.getByRole('button', { name: 'Rückgängig' })).toBeInTheDocument();
    // The last one is gone: empty state shows, undo is still offered.
    expect(screen.getByText(/Tippe auf das Herz/)).toBeInTheDocument();
    await act(async () => vi.advanceTimersByTime(5000));
    expect(screen.queryByRole('button', { name: 'Rückgängig' })).toBeNull();
    expect(favorites()).toEqual([]);
  });

  it('keeps the Favoriten tab active on episodes opened from here, also on prev/next', async () => {
    useAppStore.getState().toggleFavorite('ddf', 'ddf-047');
    renderAt('/ddf/favoriten');
    await rows();
    const activeTab = () =>
      screen.getByRole('navigation', { name: 'Hauptnavigation' }).querySelector('[aria-current="page"]');

    await userEvent.click(within(screen.getByRole('list')).getByRole('link'));
    await screen.findByRole('heading', { level: 1, name: /^Folge 47:/ });
    expect(activeTab()).toHaveTextContent('Favoriten');

    await userEvent.click(screen.getByRole('link', { name: 'Nächste: Folge 48' }));
    await screen.findByRole('heading', { level: 1, name: /^Folge 48:/ });
    expect(activeTab()).toHaveTextContent('Favoriten');
  });

  it('keeps favourites per series', async () => {
    useAppStore.getState().toggleFavorite('ddf-kids', 'ddf-kids-001');
    renderAt('/ddf/favoriten');
    expect(await screen.findByText(/Tippe auf das Herz/)).toBeInTheDocument();
  });
});
