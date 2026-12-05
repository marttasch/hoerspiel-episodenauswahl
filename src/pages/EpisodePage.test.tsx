import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ddf } from '@/config/series/ddf';
import { ddfKids } from '@/config/series/ddfKids';
import { routes } from '@/router';
import { useAppStore } from '@/store/useAppStore';
import { jsonResponse, loadSeriesFile } from '@/test/fixtures';
import { resetStore } from '@/test/resetStore';

function renderAt(...entries: string[]) {
  const router = createMemoryRouter(routes, { initialEntries: entries, initialIndex: entries.length - 1 });
  render(<RouterProvider router={router} />);
  return router;
}

const heading = (name: RegExp) => screen.findByRole('heading', { level: 1, name });

describe('EpisodePage', () => {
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
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('shows number, date, age, title, description and streaming links', async () => {
    renderAt('/ddf/folge/47');
    await heading(/^Folge 47:\s*… und der giftige Gockel$/);
    expect(screen.getByText('Folge 47 · 24.11.1989 · ab 8')).toBeInTheDocument();
    expect(screen.getByText(/Millionen werden sterben/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Cover: … und der giftige Gockel' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Anhören auf' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Offizielle Seite' })).toHaveAttribute('target', '_blank');
  });

  it('links to the previous and next episode, skipping gaps', async () => {
    const router = renderAt('/ddf/folge/81');
    await heading(/^Folge 81:/);
    expect(screen.getByRole('link', { name: 'Vorherige: Folge 80' })).toHaveAttribute('href', '/ddf/folge/80');
    await userEvent.click(screen.getByRole('link', { name: 'Nächste: Folge 83' }));
    await heading(/^Folge 83:/);
    expect(router.state.location.pathname).toBe('/ddf/folge/83');
  });

  it('shows specials without number, age or neighbours', async () => {
    renderAt('/ddf/special/das-dorf-der-teufel');
    await heading(/^Special:\s*Das Dorf der Teufel$/);
    expect(screen.getByText('Special · 10.10.2025')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^Vorherige/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /^Nächste/ })).toBeNull();
  });

  it('toggles the favourite', async () => {
    renderAt('/ddf/folge/47');
    await userEvent.click(await screen.findByRole('button', { name: 'Zu Favoriten hinzufügen' }));
    expect(useAppStore.getState().favorites).toEqual({ ddf: ['ddf-047'] });
    expect(screen.getByRole('button', { name: 'Aus Favoriten entfernen' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('goes back within the app', async () => {
    const router = renderAt('/ddf/suchen?q=gockel', '/ddf/folge/47');
    await userEvent.click(await screen.findByRole('button', { name: 'Zurück' }));
    await screen.findByRole('heading', { name: 'Suchen' });
    expect(router.state.location.search).toBe('?q=gockel');
  });

  it('opens Suchen when there is no in-app history (shared link)', async () => {
    const router = renderAt('/ddf/folge/47');
    await userEvent.click(await screen.findByRole('button', { name: 'Zurück' }));
    await screen.findByRole('heading', { name: 'Suchen' });
    expect(router.state.location.pathname).toBe('/ddf/suchen');
  });

  it('uses the share sheet when there is one', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, share });
    renderAt('/ddf/folge/47');
    await userEvent.click(await screen.findByRole('button', { name: 'Folge teilen' }));
    expect(share).toHaveBeenCalledWith({
      title: 'Die drei ??? – Folge 47: … und der giftige Gockel',
      url: window.location.href,
    });
  });

  it('copies the link when there is no share sheet', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
    renderAt('/ddf/folge/47');
    await userEvent.click(await screen.findByRole('button', { name: 'Folge teilen' }));
    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(await screen.findByText('Link kopiert')).toBeInTheDocument();
  });

  it('collapses long descriptions behind "Mehr lesen"', async () => {
    // jsdom has no layout: pretend the text is taller than its 8 lines.
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(500);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(200);
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private callback: () => void) {}
        observe() {
          this.callback();
        }
        disconnect() {}
      },
    );
    renderAt('/ddf/folge/47');
    const more = await screen.findByRole('button', { name: 'Mehr lesen' });
    expect(more).toHaveAttribute('aria-expanded', 'false');
    await act(async () => more.click());
    expect(screen.getByRole('button', { name: 'Weniger anzeigen' })).toHaveAttribute('aria-expanded', 'true');
  });
});
