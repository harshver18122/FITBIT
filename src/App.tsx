import React, { useState } from 'react';
import { AiAndDevicesView } from './components/AiAndDevicesView';
import { ExploreView } from './components/ExploreView';
import { AuthUser, LoginRegisterView } from './components/LoginRegisterView';
import { MobileTabletGate } from './components/MobileTabletGate';
import { NutritionView } from './components/NutritionView';
import { SettingsModal } from './components/SettingsModal';
import { SocialView } from './components/SocialView';
import { TrackerView } from './components/TrackerView';
import { WorkoutsView } from './components/WorkoutsView';
import { useFitmindStore } from './store/useFitmindStore';
import { NavTab } from './types';

import { getOrCreateDeviceId } from './lib/deviceSecurity';

const AUTH_STORAGE_KEY = 'fitmind_ai_auth_v1';

function loadAuthUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    // Enforce device binding: reject any session copied from a different device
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

const NAV_ITEMS: { id: NavTab; label: string; icon: string }[] = [
  { id: 'explore', label: 'Explore', icon: 'explore' },
  { id: 'tracker', label: 'Tracker', icon: 'ecg_heart' },
  { id: 'workouts', label: 'Workouts', icon: 'fitness_center' },
  { id: 'nutrition', label: 'Food', icon: 'restaurant' },
  { id: 'social', label: 'Social', icon: 'groups' },
  { id: 'ai', label: 'AI', icon: 'smart_toy' },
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
  const [activeTab, setActiveTab] = useState<NavTab>('explore');
  const [subView, setSubView] = useState<string | undefined>(undefined);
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
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  if (!authUser) {
    return (
      <MobileTabletGate>
        <LoginRegisterView onAuthenticated={handleAuthenticated} />
      </MobileTabletGate>
    );
  }

  const handleNavigate = (tab: NavTab, nextSubView?: string) => {
    setActiveTab(tab);
    setSubView(nextSubView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <MobileTabletGate>
      <div className="min-h-screen w-full bg-background text-on-background flex justify-center">
        <div className="min-h-screen w-full max-w-[430px] md:max-w-[768px] lg:max-w-[920px] px-page-margin md:px-8 safe-top pb-28 flex flex-col gap-gutter-xl">
        {/* Header: Top-Left Settings + Brand */}
        <header className="flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <button
              data-component-id="button-icon"
              data-component-type="button"
              data-component-variant="icon"
              type="button"
              aria-label="Open settings"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container-low border border-outline-variant text-on-surface transition-colors duration-state-change hover:bg-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                settings
              </span>
            </button>
            <span className="text-label-sm text-on-surface-variant">Settings</span>
          </div>

          <button
            type="button"
            onClick={() => handleNavigate('explore')}
            className="flex items-center gap-gutter-sm"
          >
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-sm bg-primary text-on-primary font-headline text-label-lg">
              F
            </span>
            <span className="font-headline text-title-md text-on-surface tracking-tight">
              FITMIND AI
            </span>
          </button>
        </header>

        <main className="flex flex-col gap-gutter-xl flex-1">
          {activeTab === 'explore' && (
            <ExploreView
              state={state}
              onQuickAdd15={addQuick15Min}
              onNavigate={handleNavigate}
              onUpgradePremium={() => handleNavigate('ai', 'premium')}
            />
          )}

          {activeTab === 'tracker' && (
            <TrackerView
              state={state}
              initialSubView={subView}
              onQuickAdd15={addQuick15Min}
              onRecordSession={recordSession}
              onToggleSaveRoute={toggleSaveRoute}
              onAddCustomRoute={addCustomRoute}
            />
          )}

          {activeTab === 'workouts' && (
            <WorkoutsView
              state={state}
              initialSubView={subView}
              onLogWorkoutExercise={logWorkoutExercise}
            />
          )}

          {activeTab === 'nutrition' && (
            <NutritionView
              state={state}
              onLogMeal={logMeal}
              onRemoveMeal={removeMeal}
            />
          )}

          {activeTab === 'social' && (
            <SocialView
              state={state}
              initialSubView={subView}
              onToggleKudos={toggleKudos}
              onAddComment={addComment}
              onToggleShare={toggleShareSession}
              onToggleJoinChallenge={toggleJoinChallenge}
              onToggleJoinClub={toggleJoinClub}
              onCreateClub={createClub}
              onToggleFollowAthlete={toggleFollowAthlete}
            />
          )}

          {activeTab === 'ai' && (
            <AiAndDevicesView
              state={state}
              initialSubView={subView}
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
        </main>

        {/* Footer Disclaimer */}
        <footer className="pt-gutter-md border-t border-outline-variant flex items-center justify-between gap-gutter-md">
          <span className="text-label-sm text-on-surface-variant">
            Fitness tracking tool · Not medical advice
          </span>
          <span className="text-label-sm text-on-surface-variant">18+ India</span>
        </footer>
      </div>

      {/* Bottom Mobile/Tablet App Navigation */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] md:max-w-[768px] lg:max-w-[920px] bg-surface-container-lowest/95 backdrop-blur border-t border-outline-variant px-gutter-xs md:px-gutter-lg pt-gutter-xs safe-bottom grid grid-cols-6 gap-gutter-xs md:gap-gutter-sm z-40"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`flex flex-col items-center justify-center py-gutter-xs rounded-md transition-colors duration-state-change ${
                active ? 'text-primary bg-surface-container-low' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {item.icon}
              </span>
              <span className="text-[11px] font-medium leading-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <SettingsModal
        open={settingsOpen}
        settings={state.settings}
        authUser={authUser}
        onClose={() => setSettingsOpen(false)}
        onUpdate={updateSettings}
        onResetDemo={resetDemoData}
        onSignOut={handleSignOut}
      />
    </div>
    </MobileTabletGate>
  );
};

export default App;
