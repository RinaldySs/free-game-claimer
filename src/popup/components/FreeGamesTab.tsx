import { useState } from 'react';
import { STORES } from '../../shared/constants';
import { formatRelativeTime } from '../../shared/format';
import type { FreeGame, StoreId } from '../../types';
import { GameCard } from './GameCard';
import { StoreFilter } from './StoreFilter';

interface FreeGamesTabProps {
  games: FreeGame[];
  enabledStores: Record<StoreId, boolean>;
  selectedStore: StoreId | null;
  lastCheckedAt: string | null;
  isChecking: boolean;
  storeErrors: Partial<Record<StoreId, string>>;
  onSelectStore: (store: StoreId | null) => void;
  onClaimGame: (gameId: string) => void;
  onClaimAll: (store?: StoreId) => void;
}

export function FreeGamesTab({
  games,
  enabledStores,
  selectedStore,
  lastCheckedAt,
  isChecking,
  storeErrors,
  onSelectStore,
  onClaimGame,
  onClaimAll,
}: FreeGamesTabProps) {
  const [showClaimed, setShowClaimed] = useState(false);

  const hasEnabledStores = Object.values(enabledStores).some(Boolean);
  const enabledGames = games.filter(
    (g) => enabledStores[g.store] && g.status !== 'region_unavailable',
  );
  const activeSelectedStore =
    selectedStore && enabledStores[selectedStore] ? selectedStore : null;

  const storeGames = activeSelectedStore
    ? enabledGames.filter((g) => g.store === activeSelectedStore)
    : enabledGames;

  const unclaimedGames = storeGames.filter((g) => g.status !== 'claimed');
  const claimedInViewCount = storeGames.length - unclaimedGames.length;
  const visibleGames = showClaimed ? storeGames : unclaimedGames;

  const activeError = activeSelectedStore ? storeErrors[activeSelectedStore] : undefined;

  return (
    <div>
      <StoreFilter
        enabledStores={enabledStores}
        selectedStore={activeSelectedStore}
        onSelect={onSelectStore}
      />

      <div className="action-bar">
        <span className="action-meta">
          {unclaimedGames.length} available · Checked {formatRelativeTime(lastCheckedAt)}
        </span>
        <div className="action-bar-right">
          {claimedInViewCount > 0 && (
            <button
              type="button"
              className="btn-link-sm"
              onClick={() => setShowClaimed((prev) => !prev)}
            >
              {showClaimed ? 'Hide claimed' : `Show claimed (${claimedInViewCount})`}
            </button>
          )}
          {unclaimedGames.length > 0 && (
            <button
              type="button"
              className="btn-primary"
              disabled={isChecking}
              onClick={() => onClaimAll(activeSelectedStore ?? undefined)}
            >
              Claim All ({unclaimedGames.length})
            </button>
          )}
        </div>
      </div>

      {activeError && activeSelectedStore && (
        <div className="error-banner">
          {STORES[activeSelectedStore].displayName}: {activeError}
        </div>
      )}

      {visibleGames.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-title">
            {!hasEnabledStores
              ? 'All stores are disabled'
              : isChecking
                ? 'Scanning stores for giveaways...'
                : claimedInViewCount > 0
                  ? 'All caught up!'
                  : 'No active free games found'}
          </div>
          <p>
            {!hasEnabledStores
              ? 'Enable at least one store in Settings to see free games.'
              : claimedInViewCount > 0
                ? activeSelectedStore
                  ? `You've already claimed all active giveaways on ${STORES[activeSelectedStore].displayName}.`
                  : "You've already claimed all active giveaways across your enabled stores."
                : activeSelectedStore
                  ? `No current giveaways detected on ${STORES[activeSelectedStore].displayName}.`
                  : 'Click Check above to scan your enabled stores for free games.'}
          </p>
        </div>
      ) : (
        <div className="game-list">
          {visibleGames.map((game) => (
            <GameCard key={game.id} game={game} onClaim={onClaimGame} />
          ))}
        </div>
      )}
    </div>
  );
}
