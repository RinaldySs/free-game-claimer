import { STORE_ORDER, STORES } from '../../shared/constants';
import type { StoreId } from '../../types';

interface StoreFilterProps {
  selectedStore: StoreId | null;
  onSelect: (store: StoreId | null) => void;
}

export function StoreFilter({ selectedStore, onSelect }: StoreFilterProps) {
  return (
    <div className="store-filter" role="group" aria-label="Filter by store">
      {STORE_ORDER.map((storeId) => {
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
