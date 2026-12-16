import { STORES } from '../shared/constants';
import type { FreeGame, StoreId, UserSettings } from '../types';

export async function updateBadge(
  games: FreeGame[],
  enabledStores?: Record<StoreId, boolean>,
): Promise<void> {
  const unclaimedCount = games.filter(
    (g) =>
      (!enabledStores || enabledStores[g.store]) &&
      (g.status === 'available' ||
        g.status === 'login_required' ||
        g.status === 'captcha_required'),
  ).length;

  await chrome.action.setBadgeText({
    text: unclaimedCount > 0 ? String(unclaimedCount) : '',
  });
  await chrome.action.setBadgeBackgroundColor({
    color: unclaimedCount > 0 ? '#22c55e' : '#6b7280',
  });
}

export async function notifyUser(
  settings: UserSettings,
  id: string,
  title: string,
  message: string,
): Promise<void> {
  if (!settings.notificationsEnabled) return;

  try {
    await chrome.notifications.create(id, {
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icons/icon-128.png'),
      title,
      message,
      priority: 1,
    });
  } catch {
    // Ignore notification permission or platform errors
  }
}

export async function notifyNewGames(settings: UserSettings, newGames: FreeGame[]): Promise<void> {
  if (newGames.length === 0) return;

  if (newGames.length === 1) {
    const game = newGames[0];
    await notifyUser(
      settings,
      `fgc-new-${game.id}`,
      `New Free Game on ${STORES[game.store].displayName}`,
      `${game.title} is available to claim now.`,
    );
    return;
  }

  await notifyUser(
    settings,
    `fgc-new-batch-${Date.now()}`,
    `${newGames.length} New Free Games Found`,
    newGames.map((g) => g.title).slice(0, 3).join(', ') +
      (newGames.length > 3 ? ` and ${newGames.length - 3} more` : ''),
  );
}

export async function notifyClaimOutcome(
  settings: UserSettings,
  game: FreeGame,
  outcome: 'claimed' | 'login_required' | 'captcha_required',
): Promise<void> {
  const storeName = STORES[game.store].displayName;
  if (outcome === 'claimed') {
    await notifyUser(
      settings,
      `fgc-claimed-${game.id}`,
      `Claimed on ${storeName}`,
      `${game.title} has been added to your library.`,
    );
  } else if (outcome === 'login_required') {
    await notifyUser(
      settings,
      `fgc-login-${game.id}`,
      `Sign In Required (${storeName})`,
      `Please sign in to ${storeName} in the opened tab to claim ${game.title}.`,
    );
  } else {
    await notifyUser(
      settings,
      `fgc-captcha-${game.id}`,
      `Verification Required (${storeName})`,
      `Please complete the security check in the opened tab to claim ${game.title}.`,
    );
  }
}
