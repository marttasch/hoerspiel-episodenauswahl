import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { isSeriesId } from '@/config/series';
import type { Episode } from '@/types';

export type Theme = 'system' | 'light' | 'dark';

/** In-memory episode data of one series. Never persisted. */
export type EpisodesEntry =
  | { status: 'loading' }
  | { status: 'ready'; episodes: Episode[] }
  | { status: 'error'; error: string };

export const STORAGE_KEY = 'hoerspiel-episodenauswahl';
export const STORAGE_VERSION = 1;

interface PersistedState {
  /** Last used series id, or null before the first choice. */
  currentSeries: string | null;
  /** Favourite episode ids per series id. */
  favorites: Record<string, string[]>;
  theme: Theme;
}

interface TransientState {
  /** Episode data per series id (in-memory cache). */
  episodes: Record<string, EpisodesEntry | undefined>;
  /** Currently picked random episode id per series id. */
  picked: Record<string, string | undefined>;
}

interface Actions {
  setCurrentSeries: (seriesId: string) => void;
  toggleFavorite: (seriesId: string, episodeId: string) => void;
  setTheme: (theme: Theme) => void;
  setPicked: (seriesId: string, episodeId: string | undefined) => void;
  setEpisodesEntry: (seriesId: string, entry: EpisodesEntry | undefined) => void;
}

export type AppState = PersistedState & TransientState & Actions;

const initialPersisted: PersistedState = {
  currentSeries: null,
  favorites: {},
  theme: 'system',
};

const themes: readonly Theme[] = ['system', 'light', 'dark'];

/** Drop anything invalid from persisted state (unknown series, bad theme). */
function sanitize(persisted: unknown): Partial<PersistedState> {
  if (!persisted || typeof persisted !== 'object') return {};
  const p = persisted as Partial<Record<keyof PersistedState, unknown>>;
  const result: Partial<PersistedState> = {};
  if (typeof p.currentSeries === 'string' && isSeriesId(p.currentSeries)) {
    result.currentSeries = p.currentSeries;
  }
  if (typeof p.theme === 'string' && (themes as string[]).includes(p.theme)) {
    result.theme = p.theme as Theme;
  }
  if (p.favorites && typeof p.favorites === 'object') {
    const favorites: Record<string, string[]> = {};
    for (const [seriesId, ids] of Object.entries(p.favorites)) {
      if (Array.isArray(ids)) favorites[seriesId] = ids.filter((id) => typeof id === 'string');
    }
    result.favorites = favorites;
  }
  return result;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      ...initialPersisted,
      episodes: {},
      picked: {},

      setCurrentSeries: (seriesId) => set({ currentSeries: seriesId }),

      toggleFavorite: (seriesId, episodeId) =>
        set((state) => {
          const current = state.favorites[seriesId] ?? [];
          const next = current.includes(episodeId)
            ? current.filter((id) => id !== episodeId)
            : [...current, episodeId];
          return { favorites: { ...state.favorites, [seriesId]: next } };
        }),

      setTheme: (theme) => set({ theme }),

      setPicked: (seriesId, episodeId) =>
        set((state) => ({ picked: { ...state.picked, [seriesId]: episodeId } })),

      setEpisodesEntry: (seriesId, entry) =>
        set((state) => ({ episodes: { ...state.episodes, [seriesId]: entry } })),
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (state): PersistedState => ({
        currentSeries: state.currentSeries,
        favorites: state.favorites,
        theme: state.theme,
      }),
      merge: (persisted, current) => ({ ...current, ...sanitize(persisted) }),
    },
  ),
);

/** Favourite ids of one series (stable empty array when none). */
const noFavorites: string[] = [];
export const selectFavorites = (seriesId: string) => (state: AppState) =>
  state.favorites[seriesId] ?? noFavorites;
