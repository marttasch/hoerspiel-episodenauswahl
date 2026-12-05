import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '@/test/resetStore';
import { selectFavorites, STORAGE_KEY, STORAGE_VERSION, useAppStore } from './useAppStore';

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

  it('persists only series, favourites and theme, with version 1', () => {
    const s = useAppStore.getState();
    s.setCurrentSeries('ddf');
    s.toggleFavorite('ddf', 'ddf-047');
    s.setTheme('dark');
    s.setPicked('ddf', 'ddf-047');
    s.setEpisodesEntry('ddf', { status: 'ready', episodes: [] });

    expect(STORAGE_VERSION).toBe(1);
    expect(persisted()).toEqual({
      version: 1,
      state: { currentSeries: 'ddf', favorites: { ddf: ['ddf-047'] }, theme: 'dark' },
    });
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
      JSON.stringify({ version: 1, state: { currentSeries: 'tkkg', favorites: null, theme: 'neon' } }),
    );
    await useAppStore.persist.rehydrate();
    s = useAppStore.getState();
    expect(s.currentSeries).toBeNull();
    expect(s.favorites).toEqual({});
    expect(s.theme).toBe('system');
  });
});
