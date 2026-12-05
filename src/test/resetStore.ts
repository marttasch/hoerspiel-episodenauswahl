import { useAppStore } from '@/store/useAppStore';
import { resetEpisodeRequests } from '@/data/loadEpisodes';

const initialState = useAppStore.getState();

/** Restore the store's initial state (incl. actions) and clear pending requests. */
export function resetStore() {
  useAppStore.setState(initialState, true);
  resetEpisodeRequests();
}
