import { STORE_ORDER, STORES } from '../../shared/constants';
import type { StoreId } from '../../types';

interface StoreFilterProps {
  enabledStores: Record<StoreId, boolean>;
  selectedStore: StoreId | null;
  onSelect: (store: StoreId | null) => void;
}

export function StoreFilter({ enabledStores, selectedStore, onSelect }: StoreFilterProps) {
  const visibleStores = STORE_ORDER.filter((storeId) => enabledStores[storeId]);
  if (visibleStores.length === 0) return null;

  return (
    <div className="store-filter" role="group" aria-label="Filter by store">
      {visibleStores.map((storeId) => {
        const isActive = selectedStore === storeId;
        return (
          <button
            key={storeId}
            type="button"
            className={`store-pill ${isActive ? 'active' : ''}`}
            onClick={() => onSelect(isActive ? null : storeId)}
            aria-pressed={isActive}
          >
            {STORES[storeId].shortName}
          </button>
        );
      })}
    </div>
  );
}
