import { DEFAULT_SETTINGS } from '../shared/constants';
import type { ExtensionState, RuntimeMessage } from '../types';

const isExtensionContext =
  typeof chrome !== 'undefined' &&
  typeof chrome.runtime !== 'undefined' &&
  typeof chrome.runtime.sendMessage === 'function';

let previewState: ExtensionState = {
  settings: { ...DEFAULT_SETTINGS, enabledStores: { ...DEFAULT_SETTINGS.enabledStores } },
  games: [
    {
      id: 'epic:preview-gtav',
      store: 'epic',
      title: 'Grand Theft Auto V',
      description:
        'Three very different criminals, one city. Pull off heists across Los Santos and Blaine County.',
      imageUrl:
        'https://cdn1.epicgames.com/0584d2013f0149a791e7b9bad0eec102/offer/GTAV_EGS_Artwork_1920x1080_Hero-Carousel_V06-1920x1080-1503e4b1320d5652dd4f57466c8bcb79.jpg',
      storeUrl: 'https://store.epicgames.com/en-US/p/grand-theft-auto-v',
      freeUntil: '2026-12-20T16:00:00.000Z',
      status: 'available',
      discoveredAt: new Date().toISOString(),
    },
    {
      id: 'epic:preview-ds',
      store: 'epic',
      title: 'Death Stranding',
      description:
        "Hideo Kojima's journey across a broken America: reconnect its last isolated cities.",
      imageUrl:
        'https://cdn1.epicgames.com/offer/0a9e3c5ab6684506bd624a849ca0cf39/EGS_DeathStrandingDirectorsCut_KOJIMAPRODUCTIONS_S1_2560x1440-15c452951794f9739c2b4372692c8711',
      storeUrl: 'https://store.epicgames.com/en-US/p/death-stranding',
      freeUntil: '2026-12-20T16:00:00.000Z',
      status: 'available',
      discoveredAt: new Date().toISOString(),
    },
    {
      id: 'epic:preview-fo3',
      store: 'epic',
      title: 'Fallout 3: Game of the Year Edition',
      description:
        'Experience the most acclaimed game of 2008 like never before with all five add-on packs included.',
      imageUrl:
        'https://cdn1.epicgames.com/offer/c8738a4d1ead40368eab9688b3c7d737/EGS_Fallout3GameoftheYearEdition_BethesdaGameStudios_S1_2560x1440-a2051965502c32c777f3955a14a472e2',
      storeUrl: 'https://store.epicgames.com/en-US/p/fallout-3-game-of-the-year-edition',
      freeUntil: '2026-12-20T16:00:00.000Z',
      status: 'claimed',
      discoveredAt: new Date().toISOString(),
      claimedAt: new Date().toISOString(),
    },
  ],
  claimedHistory: [
    {
      id: 'epic:preview-fo3',
      store: 'epic',
      title: 'Fallout 3: Game of the Year Edition',
      claimedAt: new Date().toISOString(),
      storeUrl: 'https://store.epicgames.com/en-US/p/fallout-3-game-of-the-year-edition',
    },
  ],
  lastCheckedAt: new Date().toISOString(),
  isChecking: false,
  storeErrors: {},
};

export async function sendRuntimeMessage(message: RuntimeMessage): Promise<ExtensionState> {
  if (isExtensionContext) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(message, (response: ExtensionState & { error?: string }) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        if (response?.error) {
          reject(new Error(response.error));
          return;
        }
        resolve(response);
      });
    });
  }

  // Dev preview fallback when running via `npm run dev` outside Chrome
  if (message.type === 'UPDATE_SETTINGS') {
    previewState = {
      ...previewState,
      settings: {
        ...previewState.settings,
        ...message.settings,
        enabledStores: {
          ...previewState.settings.enabledStores,
          ...(message.settings.enabledStores ?? {}),
        },
      },
    };
  } else if (message.type === 'CLAIM_GAME') {
    previewState = {
      ...previewState,
      games: previewState.games.map((g) =>
        g.id === message.gameId ? { ...g, status: 'claimed', claimedAt: new Date().toISOString() } : g,
      ),
    };
  } else if (message.type === 'CLAIM_ALL') {
    previewState = {
      ...previewState,
      games: previewState.games.map((g) =>
        !message.store || g.store === message.store
          ? { ...g, status: 'claimed', claimedAt: new Date().toISOString() }
          : g,
      ),
    };
  } else if (message.type === 'CLEAR_HISTORY') {
    previewState = { ...previewState, claimedHistory: [] };
  } else if (message.type === 'RESET_SETTINGS') {
    previewState = {
      ...previewState,
      settings: { ...DEFAULT_SETTINGS, enabledStores: { ...DEFAULT_SETTINGS.enabledStores } },
    };
  }
  return previewState;
}

export function openExternalUrl(url: string): void {
  if (isExtensionContext && chrome.tabs?.create) {
    chrome.tabs.create({ url });
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
