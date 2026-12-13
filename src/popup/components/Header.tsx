interface HeaderProps {
  claimedCount: number;
  isChecking: boolean;
  onCheckNow: () => void;
  onOpenHistory: () => void;
}

export function Header({ claimedCount, isChecking, onCheckNow, onOpenHistory }: HeaderProps) {
  return (
    <header className="header">
      <div className="header-brand">
        <div className="header-logo" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path
              d="M6.5 9C4.57 9 3 10.57 3 12.5V15.5C3 17.43 4.57 19 6.5 19C7.68 19 8.72 18.41 9.35 17.5H14.65C15.28 18.41 16.32 19 17.5 19C19.43 19 21 17.43 21 15.5V12.5C21 10.57 19.43 9 17.5 9H6.5Z"
              fill="#FACC15"
            />
            <path d="M7.5 12V16M5.5 14H9.5" stroke="#1E1B4B" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="15.5" cy="14.7" r="1.1" fill="#22C55E" />
            <circle cx="17.8" cy="12.8" r="1.1" fill="#EF4444" />
          </svg>
        </div>
        <div>
          <h1 className="header-title">Free Game Claimer</h1>
          <button
            type="button"
            className="header-subtitle-btn"
            onClick={onOpenHistory}
            title="View claimed games history"
          >
            {claimedCount} {claimedCount === 1 ? 'game' : 'games'} claimed
          </button>
        </div>
      </div>

      <button
        type="button"
        className="icon-btn"
        onClick={onCheckNow}
        disabled={isChecking}
        title="Check all enabled stores for free games now"
      >
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={isChecking ? 'spin' : undefined}
        >
          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
          <polyline points="21 3 21 9 15 9" />
        </svg>
        <span>{isChecking ? 'Checking...' : 'Check'}</span>
      </button>
    </header>
  );
}
