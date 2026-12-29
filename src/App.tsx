import React, { useState } from 'react';
import { AccountSettingsView } from './components/AccountSettingsView';
import { BrowseView } from './components/BrowseView';
import { DashboardView } from './components/DashboardView';
import { JournalView } from './components/JournalView';
import { AuthUser, LoginRegisterView } from './components/LoginRegisterView';
import { MobileTabletGate } from './components/MobileTabletGate';
import { ProfileView } from './components/ProfileView';
import { getOrCreateDeviceId } from './lib/deviceSecurity';
import { useFitmindStore } from './store/useFitmindStore';

type StitchTab = 'home' | 'journal' | 'browse' | 'profile';

const AUTH_STORAGE_KEY = 'fitmind_ai_auth_v1';

function loadAuthUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    const currentDeviceId = getOrCreateDeviceId();
    if (!parsed.deviceId || parsed.deviceId !== currentDeviceId) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

const NAV_ITEMS: { id: StitchTab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'track_changes' },
  { id: 'journal', label: 'Journal', icon: 'assignment' },
  { id: 'browse', label: 'Browse', icon: 'list_alt' },
  { id: 'profile', label: 'Profile', icon: 'person' },
];

export const App: React.FC = () => {
  const {
    state,
    addQuick15Min,
    recordSession,
    toggleKudos,
    addComment,
    toggleShareSession,
    logWorkoutExercise,
    logMeal,
    removeMeal,
    toggleSaveRoute,
    addCustomRoute,
    toggleJoinChallenge,
    toggleJoinClub,
    createClub,
    toggleFollowAthlete,
    toggleWearable,
    syncAllWearables,
    updateSettings,
    resetDemoData,
  } = useFitmindStore();

  const [authUser, setAuthUser] = useState<AuthUser | null>(loadAuthUser);
  const [activeTab, setActiveTab] = useState<StitchTab>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleAuthenticated = (user: AuthUser) => {
    setAuthUser(user);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    } catch {
      // ignore storage errors
    }
  };

  const handleSignOut = () => {
    setAuthUser(null);
    setSettingsOpen(false);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleNavigate = (tab: StitchTab) => {
    setSettingsOpen(false);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickAction = (
    action: 'meal' | 'bp' | 'weight' | 'activity' | 'workout'
  ) => {
    if (action === 'activity' || action === 'workout') {
      addQuick15Min();
      handleNavigate('journal');
    } else if (action === 'meal') {
      handleNavigate('browse');
    } else {
      handleNavigate('profile');
    }
  };

  if (!authUser) {
    return (
      <MobileTabletGate>
        <LoginRegisterView onAuthenticated={handleAuthenticated} />
      </MobileTabletGate>
    );
  }

  return (
    <MobileTabletGate>
      <div className="min-h-screen w-full bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background flex justify-center">
        <div className="min-h-screen w-full max-w-[430px] md:max-w-[768px] lg:max-w-[920px] px-page-margin md:px-8 safe-top pb-28 flex flex-col gap-gutter-xl relative">
          <main className="flex-1 flex flex-col">
            {settingsOpen ? (
              <AccountSettingsView
                settings={state.settings}
                authUser={authUser}
                onBack={() => setSettingsOpen(false)}
                onUpdate={updateSettings}
                onResetAll={resetDemoData}
                onSignOut={handleSignOut}
              />
            ) : (
              <>
                {activeTab === 'home' && (
                  <DashboardView
                    state={state}
                    authUser={authUser}
                    onOpenSettings={() => setSettingsOpen(true)}
                    onQuickAction={handleQuickAction}
                    onOpenBrowse={() => handleNavigate('browse')}
                  />
                )}
                {activeTab === 'journal' && (
                  <JournalView
                    state={state}
                    authUser={authUser}
                    onOpenSettings={() => setSettingsOpen(true)}
                    onToggleKudos={toggleKudos}
                    onRecordSession={recordSession}
                  />
                )}
                {activeTab === 'browse' && (
                  <BrowseView
                    state={state}
                    authUser={authUser}
                    onOpenSettings={() => setSettingsOpen(true)}
                    onQuickAdd15={addQuick15Min}
                    onRecordSession={recordSession}
                    onToggleSaveRoute={toggleSaveRoute}
                    onAddCustomRoute={addCustomRoute}
                    onLogWorkoutExercise={logWorkoutExercise}
                    onLogMeal={logMeal}
                    onRemoveMeal={removeMeal}
                    onToggleKudos={toggleKudos}
                    onAddComment={addComment}
                    onToggleShare={toggleShareSession}
                    onToggleJoinChallenge={toggleJoinChallenge}
                    onToggleJoinClub={toggleJoinClub}
                    onCreateClub={createClub}
                    onToggleFollowAthlete={toggleFollowAthlete}
                    onToggleWearable={toggleWearable}
                    onSyncAllWearables={syncAllWearables}
                    onTogglePremium={() =>
                      updateSettings({
                        tier: state.settings.tier === 'premium' ? 'free' : 'premium',
                      })
                    }
                    onToggleSundayReport={() =>
                      updateSettings({
                        sundayWeeklyReportOptIn: !state.settings.sundayWeeklyReportOptIn,
                      })
                    }
                  />
                )}
                {activeTab === 'profile' && (
                  <ProfileView
                    state={state}
                    authUser={authUser}
                    onOpenSettings={() => setSettingsOpen(true)}
                    onUpdateHeartGoal={(heartPointsGoal) =>
                      updateSettings({ heartPointsGoal })
                    }
                  />
                )}
              </>
            )}
          </main>
        </div>

        {/* Floating Pill Bottom Navigation Dock (Exact Stitch Design + Frosted Glass) */}
        {!settingsOpen && (
          <div className="fixed bottom-3 left-1/2 -translate-x-1/2 w-full max-w-[430px] md:max-w-[540px] px-page-margin safe-bottom z-40 pointer-events-none">
            <nav
              aria-label="Primary navigation"
              className="pointer-events-auto fit-glass-dock rounded-full px-gutter-sm py-gutter-xs grid grid-cols-4 gap-gutter-xs"
            >
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => handleNavigate(item.id)}
                    className={`relative flex flex-col items-center justify-center gap-0.5 py-2 rounded-full transition-all duration-state-change active:scale-95 ${
                      active
                        ? 'bg-light-primary/15 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className={`text-[11px] leading-tight ${active ? 'font-semibold' : 'font-medium'}`}>
                      {item.label}
                    </span>
                    {active && (
                      <span className="w-1 h-1 rounded-full bg-light-primary dark:bg-dark-primary mt-0.5" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        )}
      </div>
    </MobileTabletGate>
  );
};

export default App;
