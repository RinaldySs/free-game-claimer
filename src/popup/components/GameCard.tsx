import { useState } from 'react';
import { STORES } from '../../shared/constants';
import { formatFreeUntil } from '../../shared/format';
import type { FreeGame } from '../../types';
import { openExternalUrl } from '../runtime';

interface GameCardProps {
  game: FreeGame;
  onClaim: (gameId: string) => void;
}

export function GameCard({ game, onClaim }: GameCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const storeMeta = STORES[game.store];

  return (
    <article className="game-card">
      <div
        className="game-thumb-wrap"
        onClick={() => openExternalUrl(game.storeUrl)}
        title={`Open ${game.title} on ${storeMeta.displayName}`}
      >
        {game.imageUrl && !imgFailed ? (
          <img
            className="game-thumb"
            src={game.imageUrl}
            alt={game.title}
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="game-thumb-fallback">{storeMeta.shortName}</div>
        )}
      </div>

      <div className="game-info">
        <h2
          className="game-title"
          onClick={() => openExternalUrl(game.storeUrl)}
          title={game.title}
        >
          {game.title}
        </h2>
        <div className="game-meta">
          {storeMeta.displayName} · {formatFreeUntil(game.freeUntil)}
        </div>
        <p className="game-desc" title={game.description}>
          {game.description}
        </p>

        <div className="game-actions">
          <div>
            {game.status === 'claimed' && (
              <span className="status-badge claimed">✓ Claimed</span>
            )}
            {game.status === 'claiming' && (
              <span className="status-badge claiming">Claiming...</span>
            )}
            {game.status === 'login_required' && (
              <span className="status-badge warning" title={game.errorMessage}>
                Sign in needed
              </span>
            )}
            {game.status === 'captcha_required' && (
              <span className="status-badge warning" title={game.errorMessage}>
                Verify in tab
              </span>
            )}
            {game.status === 'failed' && (
              <span className="status-badge error" title={game.errorMessage}>
                Retry needed
              </span>
            )}
            {game.status === 'available' && (
              <button
                type="button"
                className="btn-claim-sm"
                onClick={() => onClaim(game.id)}
              >
                Claim
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
            {(game.status === 'failed' ||
              game.status === 'login_required' ||
              game.status === 'captcha_required') && (
              <button
                type="button"
                className="btn-claim-sm"
                onClick={() => onClaim(game.id)}
              >
                Retry
              </button>
            )}
            <button
              type="button"
              className="btn-link-sm"
              onClick={() => openExternalUrl(game.storeUrl)}
            >
              Store ↗
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
