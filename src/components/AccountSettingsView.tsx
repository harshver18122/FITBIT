import React, { useState } from 'react';
import { AppSettings } from '../types';
import { AuthUser } from './LoginRegisterView';

interface AccountSettingsViewProps {
  settings: AppSettings;
  authUser: AuthUser;
  onBack: () => void;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onResetAll: () => void;
  onSignOut: () => void;
}

export const AccountSettingsView: React.FC<AccountSettingsViewProps> = ({
  settings,
  authUser,
  onBack,
  onUpdate,
  onResetAll,
  onSignOut,
}) => {
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains('dark')
  );
  const [dailyReminders, setDailyReminders] = useState(true);
  const [openAccordion, setOpenAccordion] = useState<string | null>(null);

  const initials = (authUser.name || 'F')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const toggleDarkMode = () => {
    const next = document.documentElement.classList.toggle('dark');
    setIsDark(next);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify({ authUser, settings }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fitmind-account-data.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const accordions = [
    {
      id: 'maps',
      title: 'Maps & Routes',
      subtitle: '9 features · GPS, Heatmaps',
      icon: 'map',
      accent: 'secondary' as const,
      items: [
        'Route Builder',
        'Route Discovery',
        'GPS Maps',
        'Popular Routes',
        'Route Recommendations',
        'Saved Routes',
        'Route Sharing',
        'Heatmaps',
        'Segment Maps',
      ],
    },
    {
      id: 'wearables',
      title: 'Wearable & Device Sync',
      subtitle: '7 features · Garmin, Apple Health',
      icon: 'watch',
      accent: 'primary' as const,
      items: [
        'Smartwatch Integration',
        'GPS Watch Integration',
        'Heart Rate Monitor Integration',
        'Apple Health Integration',
        'Garmin Integration',
        'Wearable Activity Synchronisation',
        'Fitness Data Synchronisation',
      ],
    },
    {
      id: 'premium',
      title: 'Premium & AI Insights',
      subtitle: '6 features · ₹199/mo',
      icon: 'workspace_premium',
      accent: 'secondary' as const,
      items: [
        'Advanced Training Analysis',
        'Training Plans',
        'Route Recommendations',
        'Advanced Performance Metrics',
        'Detailed Training Insights',
        'Advanced Goals and Progress Tracking',
      ],
    },
  ];

  return (
    <div className="flex flex-col gap-gutter-xl pb-8">
      {/* Header: Top-Left Back + Settings Title */}
      <header className="flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <button
            type="button"
            aria-label="Back"
            onClick={onBack}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface transition-colors duration-state-change hover:bg-light-surface-container-high hover:dark:bg-dark-surface-container-high"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Settings
          </h1>
        </div>

        <span className="px-gutter-md py-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          FITMIND AI
        </span>
      </header>

      {/* Verified Identity Block */}
      <section className="p-gutter-lg rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
        <header className="flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-headline text-title-md">
              {initials}
            </span>
            <div className="flex flex-col">
              <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                {authUser.name}
              </h2>
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Device {authUser.deviceFingerprint} · {authUser.deviceLabel}
              </span>
            </div>
          </div>
          <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container text-label-sm">
            Verified
          </span>
        </header>

        <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
          {authUser.phone && (
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Mobile
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                +91 {authUser.phone}
              </span>
            </div>
          )}
          {authUser.email && (
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Email
              </span>
              <span className="text-label-sm text-light-on-surface dark:text-dark-on-surface">
                {authUser.email}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Subscription Plan Card */}
      <section className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
        <header className="flex items-center justify-between gap-gutter-md">
          <div className="flex flex-col">
            <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              {settings.tier === 'premium' ? 'Premium Plan' : 'Free Plan'}
            </h2>
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {settings.tier === 'premium'
                ? 'Active · Cancel anytime'
                : 'Upgrade to Premium for ₹199/month'}
            </span>
          </div>
          <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">
            {settings.tier === 'premium' ? '₹199/mo' : '₹0/mo'}
          </span>
        </header>
        <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Includes workout logs, verified Indian food database, and starter AI summaries. Cancel anytime.
        </p>
        <button
          type="button"
          onClick={() =>
            onUpdate({ tier: settings.tier === 'premium' ? 'free' : 'premium' })
          }
          className="w-full inline-flex items-center justify-center min-h-[44px] px-gutter-lg rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg"
        >
          {settings.tier === 'premium'
            ? 'Switch to Free Plan — ₹0/mo'
            : 'Upgrade to Premium — ₹199/mo'}
        </button>
      </section>

      {/* Appearance */}
      <section className="flex flex-col gap-gutter-sm">
        <h2 className="text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant px-gutter-xs">
          Appearance
        </h2>
        <div className="flex items-center justify-between gap-gutter-lg p-gutter-lg rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              Dark Mode
            </span>
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isDark
                ? 'Bluish-black theme active · Switch to Light Mode'
                : 'Light theme active · Switch to Dark Mode'}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            aria-label="Dark Mode"
            onClick={toggleDarkMode}
            className={`relative shrink-0 inline-flex items-center w-12 h-7 rounded-full border p-0.5 transition-colors duration-state-change ${
              isDark
                ? 'bg-light-primary dark:bg-dark-primary border-light-primary dark:border-dark-primary'
                : 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-outline-variant dark:border-dark-outline-variant'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full transition-transform duration-state-change ${
                isDark
                  ? 'bg-light-on-primary dark:bg-dark-on-primary translate-x-5'
                  : 'bg-light-on-surface-variant dark:bg-dark-on-surface-variant translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Notifications & Reports */}
      <section className="flex flex-col gap-gutter-sm">
        <h2 className="text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant px-gutter-xs">
          Notifications &amp; Reports
        </h2>
        <div className="flex items-center justify-between gap-gutter-lg p-gutter-lg rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              Daily Workout Reminders
            </span>
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Opt-in nudges; quiet hours 10 PM – 6 AM.
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={dailyReminders}
            onClick={() => setDailyReminders((v) => !v)}
            className={`relative shrink-0 inline-flex items-center w-12 h-7 rounded-full border p-0.5 transition-colors duration-state-change ${
              dailyReminders
                ? 'bg-light-primary dark:bg-dark-primary border-light-primary dark:border-dark-primary'
                : 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-outline-variant dark:border-dark-outline-variant'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full transition-transform duration-state-change ${
                dailyReminders
                  ? 'bg-light-on-primary dark:bg-dark-on-primary translate-x-5'
                  : 'bg-light-on-surface-variant dark:bg-dark-on-surface-variant translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-gutter-lg p-gutter-lg rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              Weekly AI Progress Report
            </span>
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Factual Sunday summary of logged activity.
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.sundayWeeklyReportOptIn}
            onClick={() =>
              onUpdate({ sundayWeeklyReportOptIn: !settings.sundayWeeklyReportOptIn })
            }
            className={`relative shrink-0 inline-flex items-center w-12 h-7 rounded-full border p-0.5 transition-colors duration-state-change ${
              settings.sundayWeeklyReportOptIn
                ? 'bg-light-primary dark:bg-dark-primary border-light-primary dark:border-dark-primary'
                : 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-outline-variant dark:border-dark-outline-variant'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full transition-transform duration-state-change ${
                settings.sundayWeeklyReportOptIn
                  ? 'bg-light-on-primary dark:bg-dark-on-primary translate-x-5'
                  : 'bg-light-on-surface-variant dark:bg-dark-on-surface-variant translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Maps, Wearables & AI Insights */}
      <section className="flex flex-col gap-gutter-sm">
        <h2 className="text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant px-gutter-xs">
          Maps, Wearables &amp; AI Insights
        </h2>
        {accordions.map((acc) => {
          const isOpen = openAccordion === acc.id;
          return (
            <div
              key={acc.id}
              className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenAccordion(isOpen ? null : acc.id)}
                className="w-full flex items-center justify-between gap-gutter-md p-gutter-lg text-left"
              >
                <div className="flex items-center gap-gutter-md">
                  <span
                    className={`inline-flex items-center justify-center w-10 h-10 rounded-full shrink-0 ${
                      acc.accent === 'secondary'
                        ? 'bg-light-secondary-container/25 dark:bg-dark-secondary-container/25 text-light-secondary dark:text-dark-secondary'
                        : 'bg-light-primary-container/25 dark:bg-dark-primary-container/25 text-light-primary dark:text-dark-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {acc.icon}
                    </span>
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {acc.title}
                    </span>
                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {acc.subtitle}
                    </span>
                  </div>
                </div>
                <span
                  className={`material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant transition-transform duration-state-change ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </button>
              {isOpen && (
                <div className="px-gutter-lg pb-gutter-lg flex flex-wrap gap-gutter-xs">
                  {acc.items.map((item) => (
                    <span
                      key={item}
                      className="px-gutter-md py-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface dark:text-dark-on-surface"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Privacy & Data */}
      <section className="flex flex-col gap-gutter-sm">
        <h2 className="text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant px-gutter-xs">
          Privacy &amp; Data
        </h2>
        <a
          href="https://github.com/harshver18122/FITBIT/releases/latest/download/FITMIND-AI.apk"
          target="_blank"
          rel="noopener noreferrer"
          className="p-gutter-lg rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-primary dark:border-dark-primary flex items-center justify-between gap-gutter-md text-left hover:bg-light-surface-container hover:dark:bg-dark-surface-container transition-colors duration-state-change"
        >
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              Download Android APK
            </span>
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Install FITMIND AI on any Android phone or tablet
            </span>
          </div>
          <span className="material-symbols-outlined text-light-primary dark:text-dark-primary" aria-hidden="true">
            android
          </span>
        </a>

        <button
          type="button"
          onClick={handleExport}
          className="p-gutter-lg rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-md text-left hover:bg-light-surface-container hover:dark:bg-dark-surface-container transition-colors duration-state-change"
        >
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              Export Account Data
            </span>
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Download workout and nutrition logs
            </span>
          </div>
          <span className="material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
            download
          </span>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="p-gutter-lg rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-md text-left hover:bg-light-surface-container hover:dark:bg-dark-surface-container transition-colors duration-state-change"
        >
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              Sign Out of This Device
            </span>
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Remove trusted session ({authUser.deviceFingerprint})
            </span>
          </div>
          <span className="material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
            logout
          </span>
        </button>
      </section>

      {/* Isolated Destructive Action */}
      <section className="pt-gutter-sm pb-gutter-lg">
        <button
          type="button"
          onClick={() => {
            onResetAll();
            onSignOut();
          }}
          className="w-full inline-flex items-center justify-center min-h-[48px] px-gutter-xl py-gutter-md rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border border-light-error dark:border-dark-error text-label-lg transition-colors duration-state-change hover:bg-light-error hover:dark:bg-dark-error hover:text-light-on-error hover:dark:text-dark-on-error"
        >
          Delete Account
        </button>
      </section>
    </div>
  );
};
