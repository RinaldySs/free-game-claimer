export type PopupTab = 'settings' | 'games';

interface TabBarProps {
  activeTab: PopupTab;
  onChange: (tab: PopupTab) => void;
}

export function TabBar({ activeTab, onChange }: TabBarProps) {
  return (
    <nav className="tab-bar" role="tablist">
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'settings'}
        className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
        onClick={() => onChange('settings')}
      >
        Settings
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'games'}
        className={`tab-btn ${activeTab === 'games' ? 'active' : ''}`}
        onClick={() => onChange('games')}
      >
        Free Games
      </button>
    </nav>
  );
}
