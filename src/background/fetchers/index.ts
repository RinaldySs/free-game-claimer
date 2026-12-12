import { STORE_ORDER } from '../../shared/constants';
import type { StoreFetchResult, StoreId, UserSettings } from '../../types';
import { fetchEpicGames } from './epic';
import { fetchGogGames } from './gog';
import { fetchIndieGalaGames } from './indiegala';
import { fetchPrimeGames } from './prime';
import { fetchSteamGames } from './steam';

const STORE_FETCHERS: Record<StoreId, () => Promise<StoreFetchResult>> = {
  epic: fetchEpicGames,
  prime: fetchPrimeGames,
  steam: fetchSteamGames,
  gog: fetchGogGames,
  indiegala: fetchIndieGalaGames,
};

export async function fetchAllEnabledStores(
  settings: UserSettings,
): Promise<StoreFetchResult[]> {
  const enabledStores = STORE_ORDER.filter((store) => settings.enabledStores[store]);
  const tasks = enabledStores.map((store) => STORE_FETCHERS[store]());
  return Promise.all(tasks);
}
