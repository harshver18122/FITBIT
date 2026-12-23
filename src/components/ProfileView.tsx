import React, { useState } from 'react';
import { FitmindState } from '../store/useFitmindStore';
import { AuthUser } from './LoginRegisterView';

interface ProfileViewProps {
  state: FitmindState;
  authUser: AuthUser;
  onOpenSettings: () => void;
  onUpdateHeartGoal: (goal: number) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  state,
  authUser,
  onOpenSettings,
  onUpdateHeartGoal,
}) => {
  const [stepsGoal, setStepsGoal] = useState('10000');
  const [bedtimeEnabled, setBedtimeEnabled] = useState(true);
  const [bedtimeStart, setBedtimeStart] = useState('11:00 pm');
  const [bedtimeWake, setBedtimeWake] = useState('6:00 am');
  const [gender, setGender] = useState('');
  const [birthday, setBirthday] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [primaryGoal, setPrimaryGoal] = useState('fat-loss');
  const [diet, setDiet] = useState('veg');

  const initials = (authUser.name || 'F')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const totalKudos = state.sessions.reduce((sum, s) => sum + s.kudosCount, 0);
  const prCount = state.sessions.filter((s) => s.isPR).length;

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Top Header */}
      <header className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            aria-label="Open settings"
            onClick={onOpenSettings}
            className="shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              settings
            </span>
          </button>

          <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-headline text-label-lg border border-light-primary dark:border-dark-primary shrink-0">
            {initials}
          </span>
        </div>

        <h1 className="font-headline text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface">
          Profile
        </h1>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-xl">
        {/* Section 1: Activity goals */}
        <section className="flex flex-col gap-gutter-lg">
          <div className="pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              Activity goals
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="relative">
              <label
                htmlFor="goal-steps"
                className="absolute -top-2 left-3 px-1 bg-light-background dark:bg-dark-background text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant z-10"
              >
                Steps
              </label>
              <select
                id="goal-steps"
                value={stepsGoal}
                onChange={(e) => setStepsGoal(e.target.value)}
                className="w-full min-h-[48px] rounded-md bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline px-gutter-md py-gutter-sm text-body-lg tabular-nums text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="8000">8,000</option>
                <option value="10000">10,000</option>
                <option value="12000">12,000</option>
                <option value="15000">15,000</option>
              </select>
            </div>

            <div className="relative">
              <label
                htmlFor="goal-heart-pts"
                className="absolute -top-2 left-3 px-1 bg-light-background dark:bg-dark-background text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant z-10"
              >
                Heart Points
              </label>
              <select
                id="goal-heart-pts"
                value={state.settings.heartPointsGoal}
                onChange={(e) => onUpdateHeartGoal(Number(e.target.value))}
                className="w-full min-h-[48px] rounded-md bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline px-gutter-md py-gutter-sm text-body-lg tabular-nums text-light-on-surface dark:text-dark-on-surface"
              >
                <option value={20}>20</option>
                <option value={30}>30</option>
                <option value={40}>40</option>
                <option value={50}>50</option>
                <option value={60}>60</option>
              </select>
            </div>
          </div>
        </section>

        {/* Section 2: Bedtime schedule */}
        <section className="flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between gap-gutter-md">
            <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              Bedtime schedule
            </h2>
            <button
              type="button"
              role="switch"
              aria-checked={bedtimeEnabled}
              aria-label="Enable bedtime schedule"
              onClick={() => setBedtimeEnabled((v) => !v)}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors duration-state-change ${
                bedtimeEnabled
                  ? 'bg-light-primary dark:bg-dark-primary'
                  : 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full transition-transform duration-state-change ${
                  bedtimeEnabled
                    ? 'bg-light-on-primary dark:bg-dark-on-primary translate-x-5'
                    : 'bg-light-on-surface-variant dark:bg-dark-on-surface-variant translate-x-0'
                }`}
              />
            </button>
          </div>

          <div
            className={`grid grid-cols-2 gap-gutter-md transition-opacity duration-state-change ${
              bedtimeEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'
            }`}
          >
            <div className="relative">
              <label
                htmlFor="bedtime-start"
                className="absolute -top-2 left-3 px-1 bg-light-background dark:bg-dark-background text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant z-10"
              >
                Get in bed
              </label>
              <select
                id="bedtime-start"
                value={bedtimeStart}
                onChange={(e) => setBedtimeStart(e.target.value)}
                className="w-full min-h-[48px] rounded-md bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline px-gutter-md py-gutter-sm text-body-lg tabular-nums text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="10:00 pm">10:00 pm</option>
                <option value="10:30 pm">10:30 pm</option>
                <option value="11:00 pm">11:00 pm</option>
                <option value="11:30 pm">11:30 pm</option>
              </select>
            </div>

            <div className="relative">
              <label
                htmlFor="bedtime-wake"
                className="absolute -top-2 left-3 px-1 bg-light-background dark:bg-dark-background text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant z-10"
              >
                Wake up
              </label>
              <select
                id="bedtime-wake"
                value={bedtimeWake}
                onChange={(e) => setBedtimeWake(e.target.value)}
                className="w-full min-h-[48px] rounded-md bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline px-gutter-md py-gutter-sm text-body-lg tabular-nums text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="5:00 am">5:00 am</option>
                <option value="5:30 am">5:30 am</option>
                <option value="6:00 am">6:00 am</option>
                <option value="6:30 am">6:30 am</option>
              </select>
            </div>
          </div>
        </section>

        {/* Section 3: About you */}
        <section className="flex flex-col gap-gutter-lg">
          <div className="pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              About you
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="relative">
              <label className="absolute -top-2 left-3 px-1 bg-light-background dark:bg-dark-background text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant z-10">
                Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full min-h-[48px] rounded-md bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="relative">
              <label className="absolute -top-2 left-3 px-1 bg-light-background dark:bg-dark-background text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant z-10">
                Birthday
              </label>
              <input
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                className="w-full min-h-[48px] rounded-md bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline px-gutter-sm py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
            </div>

            <div className="relative">
              <label className="absolute -top-2 left-3 px-1 bg-light-background dark:bg-dark-background text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant z-10">
                Weight (kg)
              </label>
              <input
                type="number"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="kg"
                className="w-full min-h-[48px] rounded-md bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline px-gutter-md py-gutter-sm text-body-lg tabular-nums text-light-on-surface dark:text-dark-on-surface"
              />
            </div>

            <div className="relative">
              <label className="absolute -top-2 left-3 px-1 bg-light-background dark:bg-dark-background text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant z-10">
                Height (cm)
              </label>
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                placeholder="cm"
                className="w-full min-h-[48px] rounded-md bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline px-gutter-md py-gutter-sm text-body-lg tabular-nums text-light-on-surface dark:text-dark-on-surface"
              />
            </div>
          </div>
        </section>

        {/* Section 4: Fitness & nutrition */}
        <section className="flex flex-col gap-gutter-lg">
          <div className="pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              Fitness &amp; nutrition
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="relative">
              <label className="absolute -top-2 left-3 px-1 bg-light-background dark:bg-dark-background text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant z-10">
                Primary goal
              </label>
              <select
                value={primaryGoal}
                onChange={(e) => setPrimaryGoal(e.target.value)}
                className="w-full min-h-[48px] rounded-md bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="fat-loss">Fat Loss</option>
                <option value="muscle-gain">Muscle Gain</option>
                <option value="endurance">Endurance</option>
              </select>
            </div>

            <div className="relative">
              <label className="absolute -top-2 left-3 px-1 bg-light-background dark:bg-dark-background text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant z-10">
                Diet
              </label>
              <select
                value={diet}
                onChange={(e) => setDiet(e.target.value)}
                className="w-full min-h-[48px] rounded-md bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="veg">Vegetarian</option>
                <option value="egg">Eggetarian</option>
                <option value="non-veg">Non-Veg</option>
              </select>
            </div>
          </div>

          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                {state.settings.tier === 'premium' ? 'Premium Plan · ₹199/mo' : 'Free Plan · ₹0/mo'}
              </span>
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                18+ verified · Device {authUser.deviceFingerprint}
              </span>
            </div>
            <span className="px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container text-label-sm tabular-nums">
              ₹199 Pro
            </span>
          </div>
        </section>
      </div>

      {/* Section 5: Athlete stats & clubs */}
      <section className="flex flex-col gap-gutter-md">
        <div className="pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
          <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
            Athlete stats &amp; clubs
          </h2>
        </div>

        <div className="grid grid-cols-4 gap-gutter-sm">
          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col items-center gap-gutter-xs text-center">
            <span className="font-headline text-title-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
              0
            </span>
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Followers
            </span>
          </div>
          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col items-center gap-gutter-xs text-center">
            <span className="font-headline text-title-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {state.athletes.filter((a) => a.isFollowing).length}
            </span>
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Following
            </span>
          </div>
          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col items-center gap-gutter-xs text-center">
            <span className="font-headline text-title-md tabular-nums text-light-secondary dark:text-dark-secondary">
              {totalKudos}
            </span>
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Kudos
            </span>
          </div>
          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col items-center gap-gutter-xs text-center">
            <span className="font-headline text-title-md tabular-nums text-light-primary dark:text-dark-primary">
              {prCount}
            </span>
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              PRs
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
