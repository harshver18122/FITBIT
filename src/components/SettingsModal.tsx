import React from 'react';
import { AppSettings } from '../types';
import { AuthUser } from './LoginRegisterView';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  authUser: AuthUser | null;
  onClose: () => void;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onResetDemo: () => void;
  onSignOut: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  authUser,
  onClose,
  onUpdate,
  onResetDemo,
  onSignOut,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-surface-container-lowest/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-label="FITMIND AI Settings"
    >
      <div className="w-full max-w-[390px] rounded-xl bg-surface-container-low border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-primary text-title-md" aria-hidden="true">
              settings
            </span>
            <h2 className="font-headline text-headline-md text-on-surface">Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container border border-outline-variant text-on-surface"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="flex flex-col gap-gutter-sm">
          <label className="flex items-center justify-between gap-gutter-md p-gutter-sm rounded-md bg-surface-container border border-outline-variant">
            <span className="text-label-sm text-on-surface">Daily Move Goal (mins)</span>
            <input
              type="number"
              min={15}
              max={180}
              step={5}
              value={settings.moveGoalMin}
              onChange={(e) => onUpdate({ moveGoalMin: Number(e.target.value) || 60 })}
              className="w-20 text-right rounded-sm bg-surface-container-low border border-outline-variant px-gutter-sm py-gutter-xs font-mono text-mono-sm text-primary tabular-nums"
            />
          </label>

          <label className="flex items-center justify-between gap-gutter-md p-gutter-sm rounded-md bg-surface-container border border-outline-variant">
            <span className="text-label-sm text-on-surface">Daily Heart Points Goal</span>
            <input
              type="number"
              min={10}
              max={120}
              step={5}
              value={settings.heartPointsGoal}
              onChange={(e) => onUpdate({ heartPointsGoal: Number(e.target.value) || 40 })}
              className="w-20 text-right rounded-sm bg-surface-container-low border border-outline-variant px-gutter-sm py-gutter-xs font-mono text-mono-sm text-secondary tabular-nums"
            />
          </label>

          <label className="flex items-center justify-between gap-gutter-md p-gutter-sm rounded-md bg-surface-container border border-outline-variant">
            <span className="text-label-sm text-on-surface">Daily Protein Target (g)</span>
            <input
              type="number"
              min={40}
              max={250}
              step={5}
              value={settings.dailyProteinGoalG}
              onChange={(e) => onUpdate({ dailyProteinGoalG: Number(e.target.value) || 120 })}
              className="w-20 text-right rounded-sm bg-surface-container-low border border-outline-variant px-gutter-sm py-gutter-xs font-mono text-mono-sm text-primary tabular-nums"
            />
          </label>

          <button
            type="button"
            onClick={() => onUpdate({ autoPause: !settings.autoPause })}
            className="flex items-center justify-between p-gutter-sm rounded-md bg-surface-container border border-outline-variant"
          >
            <span className="text-label-sm text-on-surface">Auto-Pause Live Activities</span>
            <span
              className={`px-gutter-sm py-[2px] rounded-full text-label-sm ${
                settings.autoPause
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-highest text-on-surface-variant'
              }`}
            >
              {settings.autoPause ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdate({ sundayWeeklyReportOptIn: !settings.sundayWeeklyReportOptIn })
            }
            className="flex items-center justify-between p-gutter-sm rounded-md bg-surface-container border border-outline-variant"
          >
            <span className="text-label-sm text-on-surface">Opt-in Sunday Weekly Report</span>
            <span
              className={`px-gutter-sm py-[2px] rounded-full text-label-sm ${
                settings.sundayWeeklyReportOptIn
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-highest text-on-surface-variant'
              }`}
            >
              {settings.sundayWeeklyReportOptIn ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdate({ tier: settings.tier === 'premium' ? 'free' : 'premium' })
            }
            className="flex items-center justify-between p-gutter-sm rounded-md bg-surface-container border border-secondary"
          >
            <span className="text-label-sm text-on-surface">Subscription Plan</span>
            <span className="font-mono text-mono-sm text-secondary">
              {settings.tier === 'premium' ? 'Premium ₹199/mo' : 'Free ₹0'}
            </span>
          </button>
        </div>

        {authUser && (
          <div className="p-gutter-sm rounded-md bg-surface-container border border-outline-variant flex items-center justify-between gap-gutter-sm">
            <div className="flex flex-col">
              <span className="text-label-lg text-on-surface">{authUser.name}</span>
              <span className="text-label-sm text-on-surface-variant">
                {[authUser.phone ? `+91 ${authUser.phone}` : '', authUser.email]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
              {authUser.deviceFingerprint && (
                <span className="text-[11px] font-mono text-primary">
                  Trusted Device: {authUser.deviceFingerprint}
                  {authUser.deviceLabel ? ` · ${authUser.deviceLabel}` : ''}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onSignOut();
              }}
              className="px-gutter-md py-gutter-xs rounded-full bg-error-container text-on-error-container text-label-sm shrink-0"
            >
              Sign Out
            </button>
          </div>
        )}

        <div className="flex items-center gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            onClick={() => {
              onResetDemo();
              onClose();
            }}
            className="px-gutter-lg min-h-[42px] rounded-full bg-surface-container border border-outline-variant text-label-sm text-on-surface-variant"
          >
            Reset All Data
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[42px] rounded-full bg-primary text-on-primary text-label-lg"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
