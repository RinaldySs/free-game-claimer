import type { CheckIntervalMinutes, StoreId, UserSettings } from '../types';

export interface StoreMeta {
  id: StoreId;
  shortName: string;
  displayName: string;
  homeUrl: string;
  accentColor: string;
}

export const STORE_ORDER: StoreId[] = ['epic', 'prime', 'steam', 'gog', 'indiegala'];

export const STORES: Record<StoreId, StoreMeta> = {
  epic: {
    id: 'epic',
    shortName: 'Epic',
    displayName: 'Epic Games',
    homeUrl: 'https://store.epicgames.com/en-US/free-games',
    accentColor: '#3b82f6',
  },
  prime: {
    id: 'prime',
    shortName: 'Prime',
    displayName: 'Prime Gaming',
    homeUrl: 'https://luna.amazon.com/claims/home',
    accentColor: '#a855f7',
  },
  steam: {
    id: 'steam',
    shortName: 'Steam',
    displayName: 'Steam',
    homeUrl: 'https://store.steampowered.com/search/?maxprice=free&specials=1',
    accentColor: '#38bdf8',
  },
  gog: {
    id: 'gog',
    shortName: 'GOG',
    displayName: 'GOG',
    homeUrl: 'https://www.gog.com/giveaway',
    accentColor: '#c084fc',
  },
  indiegala: {
    id: 'indiegala',
    shortName: 'IndieGala',
    displayName: 'IndieGala',
    homeUrl: 'https://freebies.indiegala.com/',
    accentColor: '#f43f5e',
  },
};

export const CHECK_INTERVAL_OPTIONS: Array<{
  value: CheckIntervalMinutes;
  label: string;
}> = [
  { value: 15, label: 'Every 15 minutes' },
  { value: 30, label: 'Every 30 minutes' },
  { value: 60, label: 'Every 1 hour' },
  { value: 180, label: 'Every 3 hours' },
  { value: 360, label: 'Every 6 hours' },
  { value: 720, label: 'Every 12 hours' },
  { value: 1440, label: 'Every 24 hours' },
  { value: 0, label: 'Manual only' },
];

export const DEFAULT_SETTINGS: UserSettings = {
  checkIntervalMinutes: 60,
  autoClaim: true,
  notificationsEnabled: true,
  openInBackground: true,
  region: 'auto',
  enabledStores: {
    epic: true,
    prime: true,
    steam: true,
    gog: true,
    indiegala: true,
  },
};

export const ALARM_NAME = 'fgc-check-giveaways';

export const STORAGE_KEYS = {
  SETTINGS: 'fgc_settings',
  GAMES: 'fgc_games',
  CLAIMED_HISTORY: 'fgc_claimed_history',
  LAST_CHECKED_AT: 'fgc_last_checked_at',
  IS_CHECKING: 'fgc_is_checking',
  STORE_ERRORS: 'fgc_store_errors',
} as const;
