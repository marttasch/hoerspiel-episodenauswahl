import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { animate } from 'motion/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ddf } from '@/config/series/ddf';
import { ddfKids } from '@/config/series/ddfKids';
import { routes } from '@/router';
import { useAppStore } from '@/store/useAppStore';
import { jsonResponse, loadSeriesFile } from '@/test/fixtures';
import { resetStore } from '@/test/resetStore';

const motionMock = vi.hoisted(() => ({ reducedMotion: false }));

// The scan animation finishes at once (jumping to its last keyframe), and
// reduced motion is switchable per test.
vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>();
  return {
    ...actual,
    useReducedMotion: () => motionMock.reducedMotion,
    animate: vi.fn((_value: unknown, keyframes: number[], options?: { onUpdate?: (v: number) => void }) => {
      options?.onUpdate?.(keyframes[keyframes.length - 1]);
      return Promise.resolve();
    }),
  };
});

const animateMock = vi.mocked(animate);

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const view = render(<RouterProvider router={router} />);
  return { router, ...view };
}

const pickedId = (seriesId = 'ddf') => useAppStore.getState().picked[seriesId];

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The episode heading, e.g. "Folge 47: … und der giftige Gockel" (any title if omitted). */
const findEpisodeHeading = (number?: number, title?: string) =>
  screen.findByRole('heading', {
    level: 1,
    name: new RegExp(`^Folge ${number ?? '\\d+'}:\\s*${title ? `${escape(title)}$` : ''}`),
  });

describe('RandomPage', () => {
  beforeEach(() => {
    resetStore();
    motionMock.reducedMotion = false;
    animateMock.mockClear();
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
    vi.restoreAllMocks();
  });

  it('picks an episode automatically on the first open and runs the scan once', async () => {
    renderAt('/ddf');
    const heading = await findEpisodeHeading();
    const id = pickedId();
    expect(id).toMatch(/^ddf-\d{3}$/);
    expect(heading).toHaveTextContent(String(Number(id!.slice(4))));
    expect(animateMock).toHaveBeenCalledTimes(1);
    // The scan starts at the dial's beginning.
    expect(animateMock.mock.calls[0][1]).toEqual(expect.arrayContaining([0]));
    expect(document.querySelector('[aria-live]')).toHaveTextContent(/^Folge \d+: .+/);
    expect(useAppStore.getState().pickHistory.ddf).toEqual([id]);
  });

  it('shows the saved pick without a new scan, also after remounting', async () => {
    useAppStore.getState().setPicked('ddf', 'ddf-047');
    const first = renderAt('/ddf');
    await findEpisodeHeading(47, '… und der giftige Gockel');
    expect(screen.getByText('24.11.1989')).toBeInTheDocument();
    first.unmount();

    const { router } = renderAt('/ddf');
    await findEpisodeHeading(47, '… und der giftige Gockel');

    // Tab change and back.
    await act(() => router.navigate('/ddf/suchen'));
    await screen.findByRole('heading', { name: 'Suchen' });
    await act(() => router.navigate('/ddf'));
    await findEpisodeHeading(47, '… und der giftige Gockel');

    expect(animateMock).not.toHaveBeenCalled();
    expect(pickedId()).toBe('ddf-047');
  });

  it('shows the description of the shown episode', async () => {
    const episode = loadSeriesFile('ddf').episodes.find((e) => e.id === 'ddf-047')!;
    useAppStore.getState().setPicked('ddf', 'ddf-047');
    renderAt('/ddf');
    await findEpisodeHeading(47);
    expect(document.getElementById('episode-description')).toHaveTextContent(episode.description.trim());
  });

  it('shares the episode page link and links to the official page', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
    const episode = loadSeriesFile('ddf').episodes.find((e) => e.id === 'ddf-047')!;
    useAppStore.getState().setPicked('ddf', 'ddf-047');
    renderAt('/ddf');
    await findEpisodeHeading(47);
    await userEvent.click(screen.getByRole('button', { name: 'Folge teilen' }));
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/ddf/folge/47`);
    expect(screen.getByRole('link', { name: /^Mehr Infos/ })).toHaveAttribute('href', episode.pageLink);
  });

  it('toggles the shown episode as a favourite with the heart button', async () => {
    useAppStore.getState().setPicked('ddf', 'ddf-047');
    renderAt('/ddf');
    await findEpisodeHeading(47);
    const heart = screen.getByRole('button', { name: 'Zu Favoriten hinzufügen' });
    expect(heart).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(heart);
    expect(useAppStore.getState().favorites.ddf).toEqual(['ddf-047']);
    expect(screen.getByRole('button', { name: 'Aus Favoriten entfernen' })).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByRole('button', { name: 'Aus Favoriten entfernen' }));
    expect(useAppStore.getState().favorites.ddf).toEqual([]);
  });

  it('keeps the pick of each series when switching series', async () => {
    useAppStore.getState().setPicked('ddf', 'ddf-047');
    useAppStore.getState().setPicked('ddf-kids', 'ddf-kids-047');
    const { router } = renderAt('/ddf');
    await findEpisodeHeading(47, '… und der giftige Gockel');
    await act(() => router.navigate('/ddf-kids'));
    await findEpisodeHeading(47, 'Falsche Fußballfreunde');
    await act(() => router.navigate('/ddf'));
    await findEpisodeHeading(47, '… und der giftige Gockel');
    expect(animateMock).not.toHaveBeenCalled();
  });

  it('picks a new episode when the saved one no longer exists', async () => {
    useAppStore.getState().setPicked('ddf', 'ddf-999');
    renderAt('/ddf');
    await findEpisodeHeading();
    expect(pickedId()).not.toBe('ddf-999');
    expect(pickedId()).toMatch(/^ddf-\d{3}$/);
    expect(animateMock).toHaveBeenCalledTimes(1);
  });

  it('draws a different episode on "Suchlauf starten" and announces it', async () => {
    const user = userEvent.setup();
    useAppStore.getState().setPicked('ddf', 'ddf-047');
    renderAt('/ddf');
    await findEpisodeHeading(47, '… und der giftige Gockel');

    await user.click(screen.getByRole('button', { name: 'Suchlauf starten' }));
    await waitFor(() => expect(pickedId()).not.toBe('ddf-047'));
    const id = pickedId()!;
    const number = Number(id.slice(4));
    await findEpisodeHeading(number);
    expect(document.querySelector('[aria-live]')).toHaveTextContent(new RegExp(`^Folge ${number}: `));
    expect(animateMock).toHaveBeenCalledTimes(1);
    expect(useAppStore.getState().pickHistory.ddf).toEqual(['ddf-047', id]);
    expect(screen.getByRole('button', { name: 'Suchlauf starten' })).toBeEnabled();
  });

  it('steps back to the previous pick with the back button', async () => {
    const user = userEvent.setup();
    useAppStore.getState().setPicked('ddf', 'ddf-010');
    useAppStore.getState().setPicked('ddf', 'ddf-047');
    renderAt('/ddf');
    await findEpisodeHeading(47, '… und der giftige Gockel');

    const back = screen.getByRole('button', { name: 'Vorherige Folge' });
    expect(back).toBeEnabled();
    await user.click(back);
    await findEpisodeHeading(10);
    expect(pickedId()).toBe('ddf-010');
    expect(useAppStore.getState().pickHistory.ddf).toEqual(['ddf-010']);
    expect(document.querySelector('[aria-live]')).toHaveTextContent(/^Folge 10: /);
    expect(animateMock).toHaveBeenCalledTimes(1);
    // Nothing older left.
    expect(screen.getByRole('button', { name: 'Vorherige Folge' })).toBeDisabled();
  });

  it('tunes to the neighbouring episode with the arrow keys on the dial slider', async () => {
    const user = userEvent.setup();
    useAppStore.getState().setPicked('ddf', 'ddf-047');
    renderAt('/ddf');
    await findEpisodeHeading(47, '… und der giftige Gockel');

    const slider = screen.getByRole('slider', { name: 'Folge einstellen' });
    expect(slider).toHaveAttribute('aria-valuenow', '47');
    slider.focus();
    await user.keyboard('{ArrowRight}');
    await findEpisodeHeading(48);
    expect(pickedId()).toBe('ddf-048');
    expect(useAppStore.getState().pickHistory.ddf).toEqual(['ddf-047', 'ddf-048']);
    await user.keyboard('{ArrowLeft}');
    await findEpisodeHeading(47);
  });

  it('tunes by dragging the dial and settles on the nearest episode', async () => {
    useAppStore.getState().setPicked('ddf', 'ddf-047');
    renderAt('/ddf');
    await findEpisodeHeading(47, '… und der giftige Gockel');

    const slider = screen.getByRole('slider', { name: 'Folge einstellen' });
    const max = Number(slider.getAttribute('aria-valuemax'));
    vi.spyOn(slider, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, max - 1, 20));
    // 1px per episode: x = 81 is Folge 82, which is missing in the data → 81 (lower on a tie).
    fireEvent.pointerDown(slider, { clientX: 10, pointerId: 1 });
    fireEvent.pointerMove(slider, { clientX: 81, pointerId: 1 });
    fireEvent.pointerUp(slider, { pointerId: 1 });
    await findEpisodeHeading(81);
    expect(pickedId()).toBe('ddf-081');
  });

  it('avoids the last picks of the series', async () => {
    const user = userEvent.setup();
    // Always draw the first remaining candidate.
    vi.spyOn(Math, 'random').mockReturnValue(0);
    for (let n = 1; n <= 10; n++) {
      useAppStore.getState().setPicked('ddf', `ddf-${String(n).padStart(3, '0')}`);
    }
    renderAt('/ddf');
    await findEpisodeHeading(10);
    await user.click(screen.getByRole('button', { name: 'Suchlauf starten' }));
    await findEpisodeHeading(11);
  });

  it('disables the button while scanning', async () => {
    const user = userEvent.setup();
    useAppStore.getState().setPicked('ddf', 'ddf-047');
    let finish: () => void = () => {};
    animateMock.mockImplementationOnce(
      () => new Promise<void>((resolve) => (finish = resolve)) as unknown as ReturnType<typeof animate>,
    );
    renderAt('/ddf');
    await findEpisodeHeading(47, '… und der giftige Gockel');

    const button = screen.getByRole('button', { name: 'Suchlauf starten' });
    await user.click(button);
    expect(button).toBeDisabled();
    // The old episode stays until the needle lands.
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('… und der giftige Gockel');
    await act(async () => finish());
    await waitFor(() => expect(button).toBeEnabled());
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveTextContent('giftige Gockel');
  });

  it('does not link cover or title', async () => {
    useAppStore.getState().setPicked('ddf', 'ddf-047');
    renderAt('/ddf');
    const heading = await findEpisodeHeading(47, '… und der giftige Gockel');
    const cover = screen.getByRole('img', { name: 'Cover: … und der giftige Gockel' });
    expect(cover).toHaveAttribute('src', '/series/ddf/covers/ddf-047.webp');
    expect(cover).toHaveAttribute('width', '228');
    expect(cover).toHaveAttribute('height', '228');
    expect(cover.closest('a')).toBeNull();
    expect(heading.closest('a')).toBeNull();
    expect(within(heading).queryByRole('link')).toBeNull();
  });

  it('shows only the platforms the episode has links for', async () => {
    // ddf-047 has Spotify, Apple, Amazon and Deezer, but no YouTube.
    useAppStore.getState().setPicked('ddf', 'ddf-047');
    renderAt('/ddf');
    await findEpisodeHeading(47, '… und der giftige Gockel');

    const list = screen.getByRole('list', { name: 'Anhören auf' });
    const links = within(list).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual(['Spotify', 'Apple', 'Amazon', 'Deezer']);
    const spotify = within(list).getByRole('link', { name: /Spotify/ });
    expect(spotify).toHaveAttribute('href', 'https://open.spotify.com/album/3iWNsrEs9D0FFlKFfscdvL');
    expect(spotify).toHaveAttribute('target', '_blank');
    expect(spotify).toHaveAttribute('rel', 'noopener noreferrer');
    expect(within(list).getByRole('link', { name: /Apple Music/ })).toBeInTheDocument();
    expect(within(list).queryByRole('link', { name: /YouTube/ })).toBeNull();
  });

  it('jumps straight to the new pick with reduced motion', async () => {
    const user = userEvent.setup();
    motionMock.reducedMotion = true;
    useAppStore.getState().setPicked('ddf', 'ddf-047');
    renderAt('/ddf');
    await findEpisodeHeading(47, '… und der giftige Gockel');

    await user.click(screen.getByRole('button', { name: 'Suchlauf starten' }));
    await waitFor(() => expect(pickedId()).not.toBe('ddf-047'));
    await findEpisodeHeading(Number(pickedId()!.slice(4)));
    expect(animateMock).not.toHaveBeenCalled();
    const needle = screen.getByTestId('dial-needle');
    expect(needle.style.transform).toMatch(/^translateX\([\d.]+%\)$/);
  });
});
