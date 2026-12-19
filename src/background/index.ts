import { ALARM_NAME } from '../shared/constants';
import {
  clearClaimedHistory,
  getClaimedHistory,
  getExtensionState,
  getGames,
  getSettings,
  resetSettings,
  saveGames,
  saveSettings,
  setCheckStatus,
} from '../shared/storage';
import type { FreeGame, RuntimeMessage, StoreId } from '../types';
import { claimSingleGame } from './claimer';
import { fetchAllEnabledStores } from './fetchers';
import { notifyNewGames, updateBadge } from './notifications';
import { syncCheckAlarm } from './scheduler';

let isCheckRunning = false;

async function runGiveawayCheck(triggerAutoClaim: boolean): Promise<void> {
  if (isCheckRunning) return;
  isCheckRunning = true;

  try {
    const settings = await getSettings();
    await setCheckStatus(true);

    const [results, existingGames, claimedHistory] = await Promise.all([
      fetchAllEnabledStores(settings),
      getGames(),
      getClaimedHistory(),
    ]);

    const normalizeTitleKey = (store: StoreId, title: string) =>
      `${store}:${title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}`;

    const claimedIds = new Set(claimedHistory.map((item) => item.id));
    const claimedTitleKeys = new Set(
      claimedHistory.map((item) => normalizeTitleKey(item.store, item.title)),
    );
    const existingById = new Map(existingGames.map((g) => [g.id, g]));
    const existingByTitleKey = new Map(
      existingGames.map((g) => [normalizeTitleKey(g.store, g.title), g]),
    );
    const storeErrors: Partial<Record<StoreId, string>> = {};
    const mergedGames: FreeGame[] = [];
    const newlyDiscovered: FreeGame[] = [];

    for (const result of results) {
      if (result.error) {
        storeErrors[result.store] = result.error;
        // Preserve previously cached games for a store if this fetch failed
        for (const cached of existingGames) {
          if (cached.store === result.store) {
            mergedGames.push(cached);
          }
        }
        continue;
      }

      for (const fetchedGame of result.games) {
        const titleKey = normalizeTitleKey(fetchedGame.store, fetchedGame.title);
        const previous = existingById.get(fetchedGame.id) ?? existingByTitleKey.get(titleKey);
        const alreadyClaimed =
          claimedIds.has(fetchedGame.id) ||
          claimedTitleKeys.has(titleKey) ||
          previous?.status === 'claimed';

        const merged: FreeGame = {
          ...fetchedGame,
          status: alreadyClaimed
            ? 'claimed'
            : previous?.status === 'region_unavailable'
              ? 'region_unavailable'
              : (previous?.status ?? 'available'),
          claimedAt: previous?.claimedAt,
          discoveredAt: previous?.discoveredAt ?? fetchedGame.discoveredAt,
        };

        mergedGames.push(merged);
        if (!previous && !alreadyClaimed) {
          newlyDiscovered.push(merged);
        }
      }
    }

    const nowIso = new Date().toISOString();
    await saveGames(mergedGames);
    await setCheckStatus(false, nowIso, storeErrors);
    await updateBadge(mergedGames, settings.enabledStores);

    if (newlyDiscovered.length > 0) {
      await notifyNewGames(settings, newlyDiscovered);
    }

    if (triggerAutoClaim && settings.autoClaim) {
      const claimable = mergedGames.filter((g) => g.status === 'available');
      for (const game of claimable) {
        await claimSingleGame(game.id, settings);
      }
    }
  } finally {
    isCheckRunning = false;
    await setCheckStatus(false);
  }
}

async function claimAllAvailable(storeFilter?: StoreId): Promise<void> {
  const [settings, games] = await Promise.all([getSettings(), getGames()]);
  const targets = games.filter(
    (g) =>
      settings.enabledStores[g.store] &&
      (g.status === 'available' || g.status === 'failed' || g.status === 'login_required') &&
      (!storeFilter || g.store === storeFilter),
  );

  for (const game of targets) {
    await claimSingleGame(game.id, settings);
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const settings = await getSettings();
  await syncCheckAlarm(settings.checkIntervalMinutes);
  await runGiveawayCheck(false);
});

chrome.runtime.onStartup.addListener(async () => {
  const settings = await getSettings();
  await syncCheckAlarm(settings.checkIntervalMinutes);
  const games = await getGames();
  await updateBadge(games, settings.enabledStores);
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_NAME) {
    await runGiveawayCheck(true);
  }
});

chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, sendResponse) => {
  (async () => {
    switch (message.type) {
      case 'GET_STATE': {
        const state = await getExtensionState();
        sendResponse(state);
        break;
      }
      case 'CHECK_NOW': {
        await runGiveawayCheck(false);
        const state = await getExtensionState();
        sendResponse(state);
        break;
      }
      case 'CLAIM_GAME': {
        const settings = await getSettings();
        await claimSingleGame(message.gameId, settings);
        const state = await getExtensionState();
        sendResponse(state);
        break;
      }
      case 'CLAIM_ALL': {
        await claimAllAvailable(message.store);
        const state = await getExtensionState();
        sendResponse(state);
        break;
      }
      case 'UPDATE_SETTINGS': {
        const prevSettings = await getSettings();
        const updated = await saveSettings(message.settings);
        if (message.settings.checkIntervalMinutes !== undefined) {
          await syncCheckAlarm(updated.checkIntervalMinutes);
        }
        if (
          message.settings.region !== undefined &&
          message.settings.region !== prevSettings.region
        ) {
          // Reset region-specific cache and re-scan for the newly selected region
          const existing = await getGames();
          await saveGames(existing.filter((g) => g.status === 'claimed'));
          await runGiveawayCheck(false);
        } else {
          const games = await getGames();
          await updateBadge(games, updated.enabledStores);
        }
        const state = await getExtensionState();
        sendResponse(state);
        break;
      }
      case 'CLEAR_HISTORY': {
        await clearClaimedHistory();
        const state = await getExtensionState();
        sendResponse(state);
        break;
      }
      case 'RESET_SETTINGS': {
        const defaults = await resetSettings();
        await syncCheckAlarm(defaults.checkIntervalMinutes);
        const games = await getGames();
        await updateBadge(games, defaults.enabledStores);
        const state = await getExtensionState();
        sendResponse(state);
        break;
      }
      default:
        sendResponse({ error: 'Unknown message type' });
    }
  })().catch((err) => {
    sendResponse({ error: err instanceof Error ? err.message : 'Background error' });
  });

  return true;
});
