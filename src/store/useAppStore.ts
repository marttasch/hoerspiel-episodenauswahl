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
export const STORAGE_VERSION = 2;

/** How many recent random picks per series a new scan avoids. */
export const PICK_HISTORY_SIZE = 10;

interface PersistedState {
  /** Last used series id, or null before the first choice. */
  currentSeries: string | null;
  /** Favourite episode ids per series id. */
  favorites: Record<string, string[]>;
  theme: Theme;
  /** Current random pick (episode id) per series id. Since version 2. */
  picked: Record<string, string | undefined>;
  /** Recent random picks per series id, oldest first, at most PICK_HISTORY_SIZE. Since version 2. */
  pickHistory: Record<string, string[]>;
}

interface TransientState {
  /** Episode data per series id (in-memory cache). */
  episodes: Record<string, EpisodesEntry | undefined>;
}

interface Actions {
  setCurrentSeries: (seriesId: string) => void;
  toggleFavorite: (seriesId: string, episodeId: string) => void;
  /** Put a removed favourite back at `index` (undo); no-op if it is already there. */
  restoreFavorite: (seriesId: string, episodeId: string, index: number) => void;
  setTheme: (theme: Theme) => void;
  /** Set the current pick of a series; a defined id is also added to its history. */
  setPicked: (seriesId: string, episodeId: string | undefined) => void;
  /**
   * Go back to the previous pick of a series: drops the newest history entry
   * and makes the one before it current. No-op with fewer than two entries.
   */
  stepBackPick: (seriesId: string) => void;
  setEpisodesEntry: (seriesId: string, entry: EpisodesEntry | undefined) => void;
}

export type AppState = PersistedState & TransientState & Actions;

const initialPersisted: PersistedState = {
  currentSeries: null,
  favorites: {},
  theme: 'system',
  picked: {},
  pickHistory: {},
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
  if (p.picked && typeof p.picked === 'object') {
    const picked: Record<string, string> = {};
    for (const [seriesId, id] of Object.entries(p.picked)) {
      if (typeof id === 'string') picked[seriesId] = id;
    }
    result.picked = picked;
  }
  if (p.pickHistory && typeof p.pickHistory === 'object') {
    const history: Record<string, string[]> = {};
    for (const [seriesId, ids] of Object.entries(p.pickHistory)) {
      if (Array.isArray(ids)) {
        history[seriesId] = ids.filter((id) => typeof id === 'string').slice(-PICK_HISTORY_SIZE);
      }
    }
    result.pickHistory = history;
  }
  return result;
}

/**
 * Upgrade older persisted state. v1 → v2 adds `picked` and `pickHistory`
 * (empty); series, favourites and theme are kept as they are.
 */
export function migrate(persisted: unknown, version: number): unknown {
  if (!persisted || typeof persisted !== 'object') return persisted;
  if (version < 2) return { ...persisted, picked: {}, pickHistory: {} };
  return persisted;
}

/** Append `id` to a pick history: no duplicates, newest last, capped. */
function pushHistory(history: readonly string[], id: string): string[] {
  return [...history.filter((h) => h !== id), id].slice(-PICK_HISTORY_SIZE);
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      ...initialPersisted,
      episodes: {},

      setCurrentSeries: (seriesId) => set({ currentSeries: seriesId }),

      toggleFavorite: (seriesId, episodeId) =>
        set((state) => {
          const current = state.favorites[seriesId] ?? [];
          const next = current.includes(episodeId)
            ? current.filter((id) => id !== episodeId)
            : [...current, episodeId];
          return { favorites: { ...state.favorites, [seriesId]: next } };
        }),

      restoreFavorite: (seriesId, episodeId, index) =>
        set((state) => {
          const current = state.favorites[seriesId] ?? [];
          if (current.includes(episodeId)) return {};
          const next = [...current];
          next.splice(Math.max(0, Math.min(index, next.length)), 0, episodeId);
          return { favorites: { ...state.favorites, [seriesId]: next } };
        }),

      setTheme: (theme) => set({ theme }),

      setPicked: (seriesId, episodeId) =>
        set((state) => ({
          picked: { ...state.picked, [seriesId]: episodeId },
          pickHistory:
            episodeId === undefined
              ? state.pickHistory
              : {
                  ...state.pickHistory,
                  [seriesId]: pushHistory(state.pickHistory[seriesId] ?? [], episodeId),
                },
        })),

      stepBackPick: (seriesId) =>
        set((state) => {
          const history = state.pickHistory[seriesId] ?? [];
          if (history.length < 2) return {};
          const rest = history.slice(0, -1);
          return {
            picked: { ...state.picked, [seriesId]: rest.at(-1) },
            pickHistory: { ...state.pickHistory, [seriesId]: rest },
          };
        }),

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
        picked: state.picked,
        pickHistory: state.pickHistory,
      }),
      migrate,
      merge: (persisted, current) => ({ ...current, ...sanitize(persisted) }),
    },
  ),
);

/** Favourite ids of one series (stable empty array when none). */
const noFavorites: string[] = [];
export const selectFavorites = (seriesId: string) => (state: AppState) =>
  state.favorites[seriesId] ?? noFavorites;

/** Recent pick ids of one series (stable empty array when none). */
const noHistory: string[] = [];
export const selectPickHistory = (seriesId: string) => (state: AppState) =>
  state.pickHistory[seriesId] ?? noHistory;
