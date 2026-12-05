import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ddf } from '@/config/series/ddf';
import { ddfKids } from '@/config/series/ddfKids';
import { routes } from '@/router';
import { jsonResponse, loadSeriesFile } from '@/test/fixtures';
import { resetStore } from '@/test/resetStore';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

const ddfData = loadSeriesFile('ddf');

/** Accessible names of the grid's links, in order. */
async function cardNames() {
  const list = await screen.findByRole('list');
  return within(list)
    .getAllByRole('link')
    .map((link) => link.textContent);
}

describe('SearchPage', () => {
  beforeEach(() => {
    resetStore();
    const files: Record<string, unknown> = {
      [ddf.dataUrl]: ddfData,
      [ddfKids.dataUrl]: loadSeriesFile('ddf-kids'),
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => (url in files ? jsonResponse(files[url]) : jsonResponse({}, 404))),
    );
  });

  it('shows every episode, newest first, linking to the episode pages', async () => {
    renderAt('/ddf/suchen');
    const names = await cardNames();
    expect(names).toHaveLength(ddfData.episodes.length);
    expect(screen.getByText(`${ddfData.episodes.length} Folgen`)).toBeInTheDocument();
    // Folge 1 (1979) is the oldest, so it comes last.
    expect(names.at(-1)).toBe('Folge 1 · 1979… und der Super-Papagei');
    const links = within(screen.getByRole('list')).getAllByRole('link');
    expect(links.at(-1)).toHaveAttribute('href', '/ddf/folge/1');
  });

  it('searches by number and keeps the query in the URL', async () => {
    const router = renderAt('/ddf/suchen');
    await cardNames();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Folgen durchsuchen' }), '47');
    expect(await cardNames()).toContain('Folge 47 · 1989… und der giftige Gockel');
    expect(screen.getByText(/^\d+ Treffer$/)).toBeInTheDocument();
    expect(router.state.location.search).toBe('?q=47');
  });

  it('restores the search from the URL and filters by type', async () => {
    renderAt('/ddf/suchen?q=papagei&typ=folgen');
    expect(await cardNames()).toEqual(['Folge 1 · 1979… und der Super-Papagei']);
    expect(screen.getByRole('searchbox')).toHaveValue('papagei');
    await userEvent.click(screen.getByRole('radio', { name: 'Specials' }));
    expect(await cardNames()).toEqual(['Special · 2004Super-Papagei 2004']);
  });

  it('switches the sort order', async () => {
    const router = renderAt('/ddf/suchen?typ=folgen');
    await cardNames();
    await userEvent.click(screen.getByRole('button', { name: 'Sortierung: Neueste zuerst' }));
    expect((await cardNames())[0]).toBe('Folge 1 · 1979… und der Super-Papagei');
    expect(router.state.location.search).toBe('?typ=folgen&sort=alt');
    expect(screen.getByRole('button', { name: 'Sortierung: Älteste zuerst' })).toBeInTheDocument();
  });

  it('offers a reset when nothing matches', async () => {
    const router = renderAt('/ddf/suchen?q=xyzzy&typ=specials&sort=alt');
    expect(await screen.findByText('Keine Folgen gefunden.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Suche zurücksetzen' }));
    expect(await cardNames()).toHaveLength(ddfData.episodes.length);
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(router.state.location.search).toBe('?sort=alt');
  });

  it('clears the field with the clear button', async () => {
    renderAt('/ddf/suchen?q=gockel');
    expect(await cardNames()).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Suche leeren' }));
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(await cardNames()).toHaveLength(ddfData.episodes.length);
  });

  it('does not carry a search over to another series', async () => {
    const router = renderAt('/ddf/suchen?q=gockel');
    expect(await cardNames()).toHaveLength(1);
    await act(() => router.navigate('/ddf-kids/suchen'));
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });
});
