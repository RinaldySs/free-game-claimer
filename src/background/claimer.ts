import { addClaimedRecord, getGames, saveGames } from '../shared/storage';
import type { ContentClaimResponse, FreeGame, StoreId, UserSettings } from '../types';
import { notifyClaimOutcome, updateBadge } from './notifications';

const TAB_LOAD_TIMEOUT_MS = 25_000;
const CLAIM_RESPONSE_TIMEOUT_MS = 20_000;

function waitForTabComplete(tabId: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener);
      reject(new Error('Store page took too long to load'));
    }, TAB_LOAD_TIMEOUT_MS);

    const listener = (
      updatedTabId: number,
      changeInfo: chrome.tabs.TabChangeInfo,
    ) => {
      if (updatedTabId === tabId && changeInfo.status === 'complete') {
        clearTimeout(timer);
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    };

    chrome.tabs.onUpdated.addListener(listener);
  });
}

function sendClaimMessage(
  tabId: number,
  game: FreeGame,
): Promise<ContentClaimResponse> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Timed out waiting for claim script response'));
    }, CLAIM_RESPONSE_TIMEOUT_MS);

    chrome.tabs.sendMessage(
      tabId,
      { type: 'CONTENT_CLAIM_REQUEST', game },
      (response?: ContentClaimResponse) => {
        clearTimeout(timer);
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        if (!response) {
          reject(new Error('No response from store page'));
          return;
        }
        resolve(response);
      },
    );
  });
}

async function updateGameStatus(
  gameId: string,
  patch: Partial<FreeGame>,
  enabledStores: Record<StoreId, boolean>,
): Promise<FreeGame | null> {
  const games = await getGames();
  let updatedGame: FreeGame | null = null;
  const next = games.map((g) => {
    if (g.id !== gameId) return g;
    updatedGame = { ...g, ...patch };
    return updatedGame;
  });
  await saveGames(next);
  await updateBadge(next, enabledStores);
  return updatedGame;
}

export async function claimSingleGame(
  gameId: string,
  settings: UserSettings,
): Promise<FreeGame | null> {
  const games = await getGames();
  const game = games.find((g) => g.id === gameId);
  if (!game) return null;
  if (game.status === 'claimed') return game;

  await updateGameStatus(
    gameId,
    { status: 'claiming', errorMessage: undefined },
    settings.enabledStores,
  );

  let tabId: number | undefined;
  try {
    const tab = await chrome.tabs.create({
      url: game.storeUrl,
      active: !settings.openInBackground,
    });
    tabId = tab.id;
    if (tabId === undefined) {
      throw new Error('Could not open store tab');
    }

    await waitForTabComplete(tabId);
    // Allow SPA hydration on modern storefronts before interacting
    await new Promise((r) => setTimeout(r, 2000));

    const response = await sendClaimMessage(tabId, game);

    if (response.status === 'claimed' || response.status === 'already_owned') {
      const updated = await updateGameStatus(
        gameId,
        {
          status: 'claimed',
          claimedAt: new Date().toISOString(),
          errorMessage: undefined,
        },
        settings.enabledStores,
      );
      await addClaimedRecord(updated ?? game);
      await notifyClaimOutcome(settings, updated ?? game, 'claimed');
      if (settings.openInBackground) {
        await chrome.tabs.remove(tabId).catch(() => {});
      }
      return updated;
    }

    if (response.status === 'login_required') {
      const updated = await updateGameStatus(
        gameId,
        {
          status: 'login_required',
          errorMessage: response.message ?? 'Please sign in to this store to claim.',
        },
        settings.enabledStores,
      );
      // Bring tab to foreground so the user can sign in safely
      await chrome.tabs.update(tabId, { active: true }).catch(() => {});
      await notifyClaimOutcome(settings, updated ?? game, 'login_required');
      return updated;
    }

    if (response.status === 'captcha_required') {
      const updated = await updateGameStatus(
        gameId,
        {
          status: 'captcha_required',
          errorMessage:
            response.message ?? 'Security verification detected. Please complete it manually.',
        },
        settings.enabledStores,
      );
      // Never bypass CAPTCHAs: surface the tab for manual user interaction
      await chrome.tabs.update(tabId, { active: true }).catch(() => {});
      await notifyClaimOutcome(settings, updated ?? game, 'captcha_required');
      return updated;
    }

    if (response.status === 'region_unavailable') {
      const updated = await updateGameStatus(
        gameId,
        {
          status: 'region_unavailable',
          errorMessage: response.message ?? 'Unavailable in your region.',
        },
        settings.enabledStores,
      );
      if (settings.openInBackground) {
        await chrome.tabs.remove(tabId).catch(() => {});
      }
      return updated;
    }

    const updated = await updateGameStatus(
      gameId,
      {
        status: 'failed',
        errorMessage: response.message ?? 'Could not complete automatic claim.',
      },
      settings.enabledStores,
    );
    return updated;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected claim error';
    return updateGameStatus(
      gameId,
      {
        status: 'failed',
        errorMessage: message,
      },
      settings.enabledStores,
    );
  }
}
