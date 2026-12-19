import { STORE_ORDER } from '../../shared/constants';
import { resolveRegionCode } from '../../shared/region';
import type { StoreFetchResult, StoreId, UserSettings } from '../../types';
import { fetchEpicGames } from './epic';
import { fetchGogGames } from './gog';
import { fetchIndieGalaGames } from './indiegala';
import { fetchPrimeGames } from './prime';
import { fetchSteamGames } from './steam';

const STORE_FETCHERS: Record<StoreId, (region: string) => Promise<StoreFetchResult>> = {
  epic: (region) => fetchEpicGames(region),
  prime: () => fetchPrimeGames(),
  steam: (region) => fetchSteamGames(region),
  gog: (region) => fetchGogGames(region),
  indiegala: () => fetchIndieGalaGames(),
};

export async function fetchAllEnabledStores(
  settings: UserSettings,
): Promise<StoreFetchResult[]> {
  const region = resolveRegionCode(settings.region);
  const enabledStores = STORE_ORDER.filter((store) => settings.enabledStores[store]);
  const tasks = enabledStores.map((store) => STORE_FETCHERS[store](region));
  return Promise.all(tasks);
}
