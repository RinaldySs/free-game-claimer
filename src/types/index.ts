export type StoreId = 'epic' | 'prime' | 'steam' | 'gog' | 'indiegala';

export type ClaimStatus =
  | 'available'
  | 'claiming'
  | 'claimed'
  | 'login_required'
  | 'captcha_required'
  | 'region_unavailable'
  | 'failed';

export interface FreeGame {
  id: string;
  store: StoreId;
  title: string;
  description: string;
  imageUrl: string;
  storeUrl: string;
  freeUntil: string | null; // ISO timestamp or null if unknown
  status: ClaimStatus;
  discoveredAt: string;
  claimedAt?: string;
  errorMessage?: string;
}

export interface ClaimedRecord {
  id: string;
  store: StoreId;
  title: string;
  claimedAt: string;
  storeUrl: string;
}

export type CheckIntervalMinutes = 0 | 15 | 30 | 60 | 180 | 360 | 720 | 1440;

export interface UserSettings {
  checkIntervalMinutes: CheckIntervalMinutes;
  autoClaim: boolean;
  notificationsEnabled: boolean;
  openInBackground: boolean;
  region: string;
  enabledStores: Record<StoreId, boolean>;
}

export interface StoreFetchResult {
  store: StoreId;
  games: FreeGame[];
  fetchedAt: string;
  error?: string;
}

export interface ExtensionState {
  settings: UserSettings;
  games: FreeGame[];
  claimedHistory: ClaimedRecord[];
  lastCheckedAt: string | null;
  isChecking: boolean;
  storeErrors: Partial<Record<StoreId, string>>;
}

export type RuntimeMessage =
  | { type: 'GET_STATE' }
  | { type: 'CHECK_NOW' }
  | { type: 'CLAIM_GAME'; gameId: string }
  | { type: 'CLAIM_ALL'; store?: StoreId }
  | { type: 'UPDATE_SETTINGS'; settings: Partial<UserSettings> }
  | { type: 'CLEAR_HISTORY' }
  | { type: 'RESET_SETTINGS' }
  | { type: 'CONTENT_CLAIM_REQUEST'; game: FreeGame };

export interface ContentClaimResponse {
  status:
    | 'claimed'
    | 'already_owned'
    | 'login_required'
    | 'captcha_required'
    | 'region_unavailable'
    | 'failed';
  message?: string;
}
