import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_SETTINGS } from '../shared/constants';
import type { ExtensionState, StoreId, UserSettings } from '../types';
import { FreeGamesTab } from './components/FreeGamesTab';
import { Header } from './components/Header';
import { SettingsTab } from './components/SettingsTab';
import { type PopupTab, TabBar } from './components/TabBar';
import { sendRuntimeMessage } from './runtime';

const INITIAL_STATE: ExtensionState = {
  settings: DEFAULT_SETTINGS,
  games: [],
  claimedHistory: [],
  lastCheckedAt: null,
  isChecking: false,
  storeErrors: {},
};

export default function App() {
  const [state, setState] = useState<ExtensionState>(INITIAL_STATE);
  const [activeTab, setActiveTab] = useState<PopupTab>('games');
  const [selectedStore, setSelectedStore] = useState<StoreId | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadState = useCallback(async () => {
    try {
      const next = await sendRuntimeMessage({ type: 'GET_STATE' });
      setState(next);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load extension state');
    }
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const handleCheckNow = async () => {
    setState((prev) => ({ ...prev, isChecking: true }));
    try {
      const next = await sendRuntimeMessage({ type: 'CHECK_NOW' });
      setState(next);
      setErrorMsg(null);
    } catch (err) {
      setState((prev) => ({ ...prev, isChecking: false }));
      setErrorMsg(err instanceof Error ? err.message : 'Failed to check giveaways');
    }
  };

  const handleClaimGame = async (gameId: string) => {
    setState((prev) => ({
      ...prev,
      games: prev.games.map((g) => (g.id === gameId ? { ...g, status: 'claiming' } : g)),
    }));
    try {
      const next = await sendRuntimeMessage({ type: 'CLAIM_GAME', gameId });
      setState(next);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to claim game');
    }
  };

  const handleClaimAll = async (store?: StoreId) => {
    try {
      const next = await sendRuntimeMessage({ type: 'CLAIM_ALL', store });
      setState(next);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to claim games');
    }
  };

  const handleUpdateSettings = async (patch: Partial<UserSettings>) => {
    try {
      const next = await sendRuntimeMessage({ type: 'UPDATE_SETTINGS', settings: patch });
      setState(next);
      if (selectedStore && !next.settings.enabledStores[selectedStore]) {
        setSelectedStore(null);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save settings');
    }
  };

  const handleClearHistory = async () => {
    const next = await sendRuntimeMessage({ type: 'CLEAR_HISTORY' });
    setState(next);
  };

  const handleResetSettings = async () => {
    const next = await sendRuntimeMessage({ type: 'RESET_SETTINGS' });
    setState(next);
  };

  const handleOpenHistory = () => {
    setActiveTab('settings');
    requestAnimationFrame(() => {
      document
        .getElementById('claim-history-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  return (
    <>
      <Header
        claimedCount={state.claimedHistory.length}
        isChecking={state.isChecking}
        onCheckNow={handleCheckNow}
        onOpenHistory={handleOpenHistory}
      />
      <TabBar activeTab={activeTab} onChange={setActiveTab} />

      <main className="content">
        {errorMsg && <div className="error-banner">{errorMsg}</div>}

        {activeTab === 'games' ? (
          <FreeGamesTab
            games={state.games}
            enabledStores={state.settings.enabledStores}
            selectedStore={selectedStore}
            lastCheckedAt={state.lastCheckedAt}
            isChecking={state.isChecking}
            storeErrors={state.storeErrors}
            onSelectStore={setSelectedStore}
            onClaimGame={handleClaimGame}
            onClaimAll={handleClaimAll}
          />
        ) : (
          <SettingsTab
            settings={state.settings}
            claimedHistory={state.claimedHistory}
            onUpdateSettings={handleUpdateSettings}
            onClearHistory={handleClearHistory}
            onResetSettings={handleResetSettings}
          />
        )}
      </main>
    </>
  );
}
