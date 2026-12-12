import { STORES } from '../../shared/constants';
import { formatRelativeTime } from '../../shared/format';
import type { FreeGame, StoreId } from '../../types';
import { GameCard } from './GameCard';
import { StoreFilter } from './StoreFilter';

interface FreeGamesTabProps {
  games: FreeGame[];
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
  selectedStore,
  lastCheckedAt,
  isChecking,
  storeErrors,
  onSelectStore,
  onClaimGame,
  onClaimAll,
}: FreeGamesTabProps) {
  const filteredGames = selectedStore
    ? games.filter((g) => g.store === selectedStore)
    : games;

  const unclaimedCount = filteredGames.filter((g) => g.status !== 'claimed').length;
  const activeError = selectedStore ? storeErrors[selectedStore] : undefined;

  return (
    <div>
      <StoreFilter selectedStore={selectedStore} onSelect={onSelectStore} />

      <div className="action-bar">
        <span className="action-meta">
          {filteredGames.length} {filteredGames.length === 1 ? 'game' : 'games'} · Checked{' '}
          {formatRelativeTime(lastCheckedAt)}
        </span>
        {unclaimedCount > 0 && (
          <button
            type="button"
            className="btn-primary"
            disabled={isChecking}
            onClick={() => onClaimAll(selectedStore ?? undefined)}
          >
            Claim All ({unclaimedCount})
          </button>
        )}
      </div>

      {activeError && selectedStore && (
        <div className="error-banner">
          {STORES[selectedStore].displayName}: {activeError}
        </div>
      )}

      {filteredGames.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-title">
            {isChecking ? 'Scanning stores for giveaways...' : 'No active free games found'}
          </div>
          <p>
            {selectedStore
              ? `No current giveaways detected on ${STORES[selectedStore].displayName}.`
              : 'Click Check above to scan Steam, Epic, GOG, IndieGala, and Prime Gaming.'}
          </p>
        </div>
      ) : (
        <div className="game-list">
          {filteredGames.map((game) => (
            <GameCard key={game.id} game={game} onClaim={onClaimGame} />
          ))}
        </div>
      )}
    </div>
  );
}
