import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

describe('SeriesPickerPage', () => {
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

  it('shows a poster card per series with counts from the data, also for non-current series', async () => {
    useAppStore.getState().setCurrentSeries('ddf');
    renderAt('/serien');
    const kids = screen.getByRole('link', { name: /Die drei \?\?\? Kids/ });
    expect(kids).toHaveAttribute('href', '/ddf-kids');
    expect(await within(kids).findByText(/^\d+ Folgen · \d+ Specials$/)).toBeInTheDocument();
    expect(within(kids).getByTestId('cover-collage').querySelectorAll('img')).toHaveLength(15);
  });

  it('marks the current series as active', () => {
    useAppStore.getState().setCurrentSeries('ddf-kids');
    renderAt('/serien');
    const links = screen.getAllByRole('link', { current: true });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute('href', '/ddf-kids');
    expect(within(links[0]).getByText('Aktiv')).toBeInTheDocument();
  });

  it('groups the series into Klassiker and Kids', () => {
    renderAt('/serien');
    const klassiker = screen.getByRole('list', { name: 'Klassiker' });
    const kids = screen.getByRole('list', { name: 'Kids' });
    expect(within(klassiker).getByRole('link', { name: /^Die drei \?\?\?(?! Kids)/ })).toHaveAttribute('href', '/ddf');
    expect(within(kids).getByRole('link', { name: /Die drei \?\?\? Kids/ })).toHaveAttribute('href', '/ddf-kids');
  });

  it('switches the theme setting', async () => {
    renderAt('/serien');
    await userEvent.click(screen.getByRole('radio', { name: 'Dunkel' }));
    expect(useAppStore.getState().theme).toBe('dark');
  });
});
