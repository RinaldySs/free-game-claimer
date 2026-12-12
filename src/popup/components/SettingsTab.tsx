import {
  CHECK_INTERVAL_OPTIONS,
  STORE_ORDER,
  STORES,
} from '../../shared/constants';
import type { CheckIntervalMinutes, StoreId, UserSettings } from '../../types';

interface SettingsTabProps {
  settings: UserSettings;
  claimedCount: number;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onClearHistory: () => void;
  onResetSettings: () => void;
}

export function SettingsTab({
  settings,
  claimedCount,
  onUpdateSettings,
  onClearHistory,
  onResetSettings,
}: SettingsTabProps) {
  const handleStoreToggle = (storeId: StoreId, checked: boolean) => {
    onUpdateSettings({
      enabledStores: {
        ...settings.enabledStores,
        [storeId]: checked,
      },
    });
  };

  return (
    <div>
      <section className="settings-section">
        <div className="settings-section-title">Schedule & Automation</div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Check Frequency</div>
            <div className="setting-desc">How often to scan for new giveaways</div>
          </div>
          <select
            className="select-input"
            aria-label="Check Frequency"
            value={settings.checkIntervalMinutes}
            onChange={(e) =>
              onUpdateSettings({
                checkIntervalMinutes: Number(e.target.value) as CheckIntervalMinutes,
              })
            }
          >
            {CHECK_INTERVAL_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Auto-Claim Free Games</div>
            <div className="setting-desc">Automatically claim new giveaways when detected</div>
          </div>
          <label className="toggle">
            <input
              type="checkbox"
              checked={settings.autoClaim}
              onChange={(e) => onUpdateSettings({ autoClaim: e.target.checked })}
            />
            <span className="toggle-slider" />
          </label>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Desktop Notifications</div>
            <div className="setting-desc">Alert when games are found, claimed, or need login</div>
          </div>
          <label className="toggle">
            <input
              type="checkbox"
              checked={settings.notificationsEnabled}
              onChange={(e) => onUpdateSettings({ notificationsEnabled: e.target.checked })}
            />
            <span className="toggle-slider" />
          </label>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Claim in Background Tabs</div>
            <div className="setting-desc">Keep focus on your current tab unless login is needed</div>
          </div>
          <label className="toggle">
            <input
              type="checkbox"
              checked={settings.openInBackground}
              onChange={(e) => onUpdateSettings({ openInBackground: e.target.checked })}
            />
            <span className="toggle-slider" />
          </label>
        </div>
      </section>

      <section className="settings-section">
        <div className="settings-section-title">Supported Stores</div>
        {STORE_ORDER.map((storeId) => (
          <div className="setting-row" key={storeId}>
            <div>
              <div className="setting-label">{STORES[storeId].displayName}</div>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.enabledStores[storeId]}
                onChange={(e) => handleStoreToggle(storeId, e.target.checked)}
              />
              <span className="toggle-slider" />
            </label>
          </div>
        ))}
      </section>

      <section className="settings-section">
        <div className="settings-section-title">Data & Maintenance</div>
        <div className="setting-desc">
          Total recorded claims: <strong>{claimedCount}</strong>. All settings and history are
          stored locally in your browser.
        </div>
        <div className="settings-footer-actions">
          <button type="button" className="btn-danger-outline" onClick={onClearHistory}>
            Clear Claim History
          </button>
          <button type="button" className="btn-secondary-outline" onClick={onResetSettings}>
            Reset Defaults
          </button>
        </div>
      </section>
    </div>
  );
}
