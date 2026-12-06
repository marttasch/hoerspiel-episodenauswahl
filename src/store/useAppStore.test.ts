import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '@/test/resetStore';
import {
  PICK_HISTORY_SIZE,
  selectFavorites,
  selectPickHistory,
  STORAGE_KEY,
  STORAGE_VERSION,
  useAppStore,
} from './useAppStore';

const persisted = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');

describe('useAppStore', () => {
  beforeEach(() => {
    resetStore();
    localStorage.clear();
  });

  it('starts without a series, without favourites and with the system theme', () => {
    const s = useAppStore.getState();
    expect(s.currentSeries).toBeNull();
    expect(s.favorites).toEqual({});
    expect(s.theme).toBe('system');
  });

  it('toggles favourites per series', () => {
    const { toggleFavorite } = useAppStore.getState();
    toggleFavorite('ddf', 'ddf-047');
    toggleFavorite('ddf-kids', 'ddf-kids-001');
    toggleFavorite('ddf', 'ddf-001');

    expect(selectFavorites('ddf')(useAppStore.getState())).toEqual(['ddf-047', 'ddf-001']);
    expect(selectFavorites('ddf-kids')(useAppStore.getState())).toEqual(['ddf-kids-001']);

    toggleFavorite('ddf', 'ddf-047');
    expect(selectFavorites('ddf')(useAppStore.getState())).toEqual(['ddf-001']);
    expect(selectFavorites('ddf-kids')(useAppStore.getState())).toEqual(['ddf-kids-001']);
  });

  it('restores a removed favourite at its old position', () => {
    const { toggleFavorite, restoreFavorite } = useAppStore.getState();
    toggleFavorite('ddf', 'ddf-001');
    toggleFavorite('ddf', 'ddf-047');
    toggleFavorite('ddf', 'ddf-100');
    toggleFavorite('ddf', 'ddf-047');
    restoreFavorite('ddf', 'ddf-047', 1);
    expect(selectFavorites('ddf')(useAppStore.getState())).toEqual(['ddf-001', 'ddf-047', 'ddf-100']);
    // Already there: unchanged.
    restoreFavorite('ddf', 'ddf-047', 0);
    expect(selectFavorites('ddf')(useAppStore.getState())).toEqual(['ddf-001', 'ddf-047', 'ddf-100']);
  });

  it('returns a stable empty favourites array for unknown series', () => {
    const state = useAppStore.getState();
    expect(selectFavorites('ddf')(state)).toBe(selectFavorites('ddf')(state));
    expect(selectFavorites('ddf')(state)).toEqual([]);
  });

  it('sets the theme', () => {
    useAppStore.getState().setTheme('dark');
    expect(useAppStore.getState().theme).toBe('dark');
    useAppStore.getState().setTheme('light');
    expect(useAppStore.getState().theme).toBe('light');
  });

  it('keeps the random pick per series', () => {
    const { setPicked } = useAppStore.getState();
    setPicked('ddf', 'ddf-047');
    setPicked('ddf-kids', 'ddf-kids-010');
    expect(useAppStore.getState().picked).toEqual({ ddf: 'ddf-047', 'ddf-kids': 'ddf-kids-010' });
  });

  it('records picks in a per-series history without duplicates, capped', () => {
    const { setPicked } = useAppStore.getState();
    setPicked('ddf', 'ddf-001');
    setPicked('ddf', 'ddf-002');
    setPicked('ddf', 'ddf-001');
    setPicked('ddf-kids', 'ddf-kids-005');
    expect(selectPickHistory('ddf')(useAppStore.getState())).toEqual(['ddf-002', 'ddf-001']);
    expect(selectPickHistory('ddf-kids')(useAppStore.getState())).toEqual(['ddf-kids-005']);

    for (let n = 10; n < 30; n++) setPicked('ddf', `ddf-0${n}`);
    const history = selectPickHistory('ddf')(useAppStore.getState());
    expect(history).toHaveLength(PICK_HISTORY_SIZE);
    expect(history.at(-1)).toBe('ddf-029');
    expect(history[0]).toBe('ddf-020');

    // Clearing the pick leaves the history alone.
    setPicked('ddf', undefined);
    expect(useAppStore.getState().picked.ddf).toBeUndefined();
    expect(selectPickHistory('ddf')(useAppStore.getState())).toHaveLength(PICK_HISTORY_SIZE);
  });

  it('steps back to the previous pick per series, no-op without one', () => {
    const { setPicked, stepBackPick } = useAppStore.getState();
    setPicked('ddf', 'ddf-001');
    setPicked('ddf', 'ddf-002');
    setPicked('ddf', 'ddf-003');
    setPicked('ddf-kids', 'ddf-kids-005');

    stepBackPick('ddf');
    expect(useAppStore.getState().picked.ddf).toBe('ddf-002');
    expect(selectPickHistory('ddf')(useAppStore.getState())).toEqual(['ddf-001', 'ddf-002']);
    stepBackPick('ddf');
    expect(useAppStore.getState().picked.ddf).toBe('ddf-001');

    // Nothing older left: stays put.
    stepBackPick('ddf');
    expect(useAppStore.getState().picked.ddf).toBe('ddf-001');
    expect(selectPickHistory('ddf')(useAppStore.getState())).toEqual(['ddf-001']);

    // Other series untouched; a single pick has nothing to go back to.
    stepBackPick('ddf-kids');
    expect(useAppStore.getState().picked['ddf-kids']).toBe('ddf-kids-005');
  });

  it('persists series, favourites, theme, picks and pick history with version 2', () => {
    const s = useAppStore.getState();
    s.setCurrentSeries('ddf');
    s.toggleFavorite('ddf', 'ddf-047');
    s.setTheme('dark');
    s.setPicked('ddf', 'ddf-047');
    s.setEpisodesEntry('ddf', { status: 'ready', episodes: [] });

    expect(STORAGE_VERSION).toBe(2);
    expect(persisted()).toEqual({
      version: 2,
      state: {
        currentSeries: 'ddf',
        favorites: { ddf: ['ddf-047'] },
        theme: 'dark',
        picked: { ddf: 'ddf-047' },
        pickHistory: { ddf: ['ddf-047'] },
      },
    });
  });

  it('migrates version 1: keeps series, favourites and theme, starts without picks', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: { currentSeries: 'ddf', favorites: { ddf: ['ddf-001'] }, theme: 'dark' },
      }),
    );
    await useAppStore.persist.rehydrate();
    const s = useAppStore.getState();
    expect(s.currentSeries).toBe('ddf');
    expect(s.favorites).toEqual({ ddf: ['ddf-001'] });
    expect(s.theme).toBe('dark');
    expect(s.picked).toEqual({});
    expect(s.pickHistory).toEqual({});
    expect(persisted().version).toBe(2);
  });

  it('restores picks and drops invalid pick values', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        state: {
          currentSeries: 'ddf',
          favorites: {},
          theme: 'system',
          picked: { ddf: 'ddf-047', 'ddf-kids': 5 },
          pickHistory: { ddf: ['ddf-001', null, 'ddf-047'], 'ddf-kids': 'x' },
        },
      }),
    );
    await useAppStore.persist.rehydrate();
    const s = useAppStore.getState();
    expect(s.picked).toEqual({ ddf: 'ddf-047' });
    expect(s.pickHistory).toEqual({ ddf: ['ddf-001', 'ddf-047'] });
  });

  it('does not use the legacy storage key', () => {
    expect(STORAGE_KEY).not.toBe('audiobook-picker-storage');
  });

  it('restores persisted state and drops invalid values', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: { currentSeries: 'ddf-kids', favorites: { ddf: ['ddf-001', 7] }, theme: 'light' },
      }),
    );
    await useAppStore.persist.rehydrate();
    let s = useAppStore.getState();
    expect(s.currentSeries).toBe('ddf-kids');
    expect(s.favorites).toEqual({ ddf: ['ddf-001'] });
    expect(s.theme).toBe('light');

    resetStore();
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, state: { currentSeries: 'benjamin-bluemchen', favorites: null, theme: 'neon' } }),
    );
    await useAppStore.persist.rehydrate();
    s = useAppStore.getState();
    expect(s.currentSeries).toBeNull();
    expect(s.favorites).toEqual({});
    expect(s.theme).toBe('system');
  });
});
