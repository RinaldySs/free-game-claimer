import { DEFAULT_SETTINGS, STORAGE_KEYS } from './constants';
import type {
  ClaimedRecord,
  ExtensionState,
  FreeGame,
  StoreId,
  UserSettings,
} from '../types';

export async function getSettings(): Promise<UserSettings> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
  const saved = result[STORAGE_KEYS.SETTINGS] as Partial<UserSettings> | undefined;
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    enabledStores: {
      ...DEFAULT_SETTINGS.enabledStores,
      ...(saved?.enabledStores ?? {}),
    },
  };
}

export async function saveSettings(partial: Partial<UserSettings>): Promise<UserSettings> {
  const current = await getSettings();
  const next: UserSettings = {
    ...current,
    ...partial,
    enabledStores: {
      ...current.enabledStores,
      ...(partial.enabledStores ?? {}),
    },
  };
  await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: next });
  return next;
}

export async function resetSettings(): Promise<UserSettings> {
  await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: DEFAULT_SETTINGS });
  return { ...DEFAULT_SETTINGS, enabledStores: { ...DEFAULT_SETTINGS.enabledStores } };
}

export async function getGames(): Promise<FreeGame[]> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.GAMES);
  return (result[STORAGE_KEYS.GAMES] as FreeGame[] | undefined) ?? [];
}

export async function saveGames(games: FreeGame[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.GAMES]: games });
}

export async function getClaimedHistory(): Promise<ClaimedRecord[]> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.CLAIMED_HISTORY);
  return (result[STORAGE_KEYS.CLAIMED_HISTORY] as ClaimedRecord[] | undefined) ?? [];
}

export async function addClaimedRecord(game: FreeGame): Promise<ClaimedRecord[]> {
  const history = await getClaimedHistory();
  if (history.some((item) => item.id === game.id)) {
    return history;
  }

  const record: ClaimedRecord = {
    id: game.id,
    store: game.store,
    title: game.title,
    claimedAt: new Date().toISOString(),
    storeUrl: game.storeUrl,
  };

  const next = [record, ...history];
  await chrome.storage.local.set({ [STORAGE_KEYS.CLAIMED_HISTORY]: next });
  return next;
}

export async function clearClaimedHistory(): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.CLAIMED_HISTORY]: [] });
}

export async function setCheckStatus(
  isChecking: boolean,
  lastCheckedAt?: string,
  storeErrors?: Partial<Record<StoreId, string>>,
): Promise<void> {
  const payload: Record<string, unknown> = {
    [STORAGE_KEYS.IS_CHECKING]: isChecking,
  };
  if (lastCheckedAt !== undefined) {
    payload[STORAGE_KEYS.LAST_CHECKED_AT] = lastCheckedAt;
  }
  if (storeErrors !== undefined) {
    payload[STORAGE_KEYS.STORE_ERRORS] = storeErrors;
  }
  await chrome.storage.local.set(payload);
}

export async function getExtensionState(): Promise<ExtensionState> {
  const result = await chrome.storage.local.get([
    STORAGE_KEYS.SETTINGS,
    STORAGE_KEYS.GAMES,
    STORAGE_KEYS.CLAIMED_HISTORY,
    STORAGE_KEYS.LAST_CHECKED_AT,
    STORAGE_KEYS.IS_CHECKING,
    STORAGE_KEYS.STORE_ERRORS,
  ]);

  const savedSettings = result[STORAGE_KEYS.SETTINGS] as Partial<UserSettings> | undefined;
  const settings: UserSettings = {
    ...DEFAULT_SETTINGS,
    ...savedSettings,
    enabledStores: {
      ...DEFAULT_SETTINGS.enabledStores,
      ...(savedSettings?.enabledStores ?? {}),
    },
  };

  return {
    settings,
    games: (result[STORAGE_KEYS.GAMES] as FreeGame[] | undefined) ?? [],
    claimedHistory: (result[STORAGE_KEYS.CLAIMED_HISTORY] as ClaimedRecord[] | undefined) ?? [],
    lastCheckedAt: (result[STORAGE_KEYS.LAST_CHECKED_AT] as string | undefined) ?? null,
    isChecking: Boolean(result[STORAGE_KEYS.IS_CHECKING]),
    storeErrors: (result[STORAGE_KEYS.STORE_ERRORS] as Partial<Record<StoreId, string>> | undefined) ?? {},
  };
}
