import React, { useState } from 'react';
import { PLATFORM_MODULES_DIRECTORY } from '../data/fitmindData';
import { FitmindState } from '../store/useFitmindStore';
import { ExploreCategoryFilter, NavTab } from '../types';
import { ActivityRingsCard } from './ActivityRingsCard';
import { SessionCard } from './SessionCard';

interface ExploreViewProps {
  state: FitmindState;
  onQuickAdd15: () => void;
  onNavigate: (tab: NavTab, subView?: string) => void;
  onUpgradePremium: () => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  state,
  onQuickAdd15,
  onNavigate,
  onUpgradePremium,
}) => {
  const [filter, setFilter] = useState<ExploreCategoryFilter>('all');

  const latestSession = state.sessions[0];
  const latestWorkout = state.workoutLogs[0];
  const totalProteinToday = state.loggedMeals.reduce((acc, m) => acc + m.proteinG, 0);

  const filterPills: { id: ExploreCategoryFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'tracker', label: 'Tracker' },
    { id: 'workouts', label: 'Workouts' },
    { id: 'nutrition', label: 'Indian Food' },
    { id: 'ai', label: 'AI & Progress' },
  ];

  const showCategory = (cat: Exclude<ExploreCategoryFilter, 'all'>) =>
    filter === 'all' || filter === cat;

  const activeDays = state.weeklyConsistency.filter((d) => d.active).length;
  const activeWeeks = activeDays === 0 ? '0/4 wks' : `${Math.min(4, Math.ceil(activeDays / 2))}/4 wks`;

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Intro */}
      <section className="flex flex-col gap-gutter-xs">
        <div className="inline-flex items-center gap-gutter-xs self-start px-gutter-md py-gutter-xs rounded-full bg-surface-container border border-outline-variant">
          <span className="w-2 h-2 rounded-full bg-primary" />
          <span className="text-label-sm text-on-surface-variant">Explore the Platform</span>
        </div>
        <h1 className="font-headline text-display-lg-mobile text-on-surface text-balance">
          Everything you need to stay consistent.
        </h1>
        <p className="text-body-md text-on-surface-variant text-pretty">
          Built for adult gym-goers in India—structured workouts, verified local nutrition, and bounded AI guidance in one place.
        </p>
      </section>

      {/* Category Filter Pills */}
      <div
        className="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs no-scrollbar"
        role="tablist"
        aria-label="Feature categories"
      >
        {filterPills.map((pill) => {
          const active = filter === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(pill.id)}
              className={`shrink-0 min-h-[36px] px-gutter-lg rounded-full text-label-sm transition-colors duration-state-change ${
                active
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span>{pill.label}</span>
            </button>
          );
        })}
      </div>

      {/* Feature Cards Stack (1-col phone, 2-col tablet) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md" aria-label="Core features">
        {showCategory('tracker') && (
          <>
            <ActivityRingsCard
              moveMinutesToday={state.moveMinutesToday}
              moveGoalMin={state.settings.moveGoalMin}
              heartPointsToday={state.heartPointsToday}
              heartPointsGoal={state.settings.heartPointsGoal}
              stepsToday={state.stepsToday}
              caloriesBurnedToday={state.caloriesBurnedToday}
              weeklyConsistency={state.weeklyConsistency}
              onQuickAdd15={onQuickAdd15}
              onOpenLiveTracker={() => onNavigate('tracker')}
            />
            {latestSession && (
              <div
                onClick={() => onNavigate('tracker')}
                className="cursor-pointer transition-transform active:scale-[0.99]"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onNavigate('tracker');
                }}
              >
                <SessionCard session={latestSession} />
              </div>
            )}
          </>
        )}

        {/* Feature 1: Workout Tracker */}
        {showCategory('workouts') && (
          <article
            data-category="workouts"
            onClick={() => onNavigate('workouts')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onNavigate('workouts');
            }}
            className="feature-card cursor-pointer p-gutter-lg rounded-lg bg-surface-container-low border border-outline-variant hover:border-primary transition-colors duration-state-change flex flex-col gap-gutter-md"
          >
            <header className="flex items-start justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary-container text-on-primary-container">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    fitness_center
                  </span>
                </span>
                <div className="flex flex-col">
                  <h2 className="font-headline text-title-md text-on-surface">Workout Tracker</h2>
                  <span className="text-label-sm text-on-surface-variant">Free &amp; Premium</span>
                </div>
              </div>
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface-container-highest text-primary text-label-sm">
                Core
              </span>
            </header>
            <p className="text-body-md text-on-surface-variant">
              Pick a beginner or intermediate split and log sets, reps, load, and effort without spreadsheet clutter.
            </p>
            {latestWorkout ? (
              <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex items-center justify-between gap-gutter-sm">
                <span className="text-label-sm text-on-surface">{latestWorkout.name}</span>
                <span className="font-mono text-mono-sm text-primary tabular-nums">
                  {latestWorkout.sets} × {latestWorkout.reps} · {latestWorkout.loadKg} kg
                </span>
              </div>
            ) : (
              <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex items-center justify-between gap-gutter-sm">
                <span className="text-label-sm text-on-surface-variant">No workouts logged yet</span>
                <span className="font-mono text-mono-sm text-primary tabular-nums">Tap to start</span>
              </div>
            )}
          </article>
        )}

        {/* Feature 2: Verified Indian Food Search */}
        {showCategory('nutrition') && (
          <article
            data-category="nutrition"
            onClick={() => onNavigate('nutrition')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onNavigate('nutrition');
            }}
            className="feature-card cursor-pointer p-gutter-lg rounded-lg bg-surface-container-low border border-outline-variant hover:border-primary transition-colors duration-state-change flex flex-col gap-gutter-md"
          >
            <header className="flex items-start justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary-container text-on-primary-container">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    restaurant
                  </span>
                </span>
                <div className="flex flex-col">
                  <h2 className="font-headline text-title-md text-on-surface">Indian Food &amp; Protein</h2>
                  <span className="text-label-sm text-on-surface-variant">
                    Verified local database · {totalProteinToday}g logged today
                  </span>
                </div>
              </div>
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface-container-highest text-primary text-label-sm">
                Local
              </span>
            </header>
            <p className="text-body-md text-on-surface-variant">
              Plan affordable high-protein meals with everyday Indian foods—paneer, soya chunks, moong dal chilla, and eggs.
            </p>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <div className="p-gutter-sm rounded-md bg-surface-container border border-outline-variant flex flex-col">
                <span className="text-label-sm text-on-surface">Paneer Bhurji (150g)</span>
                <span className="font-mono text-mono-sm text-primary tabular-nums">24g protein</span>
              </div>
              <div className="p-gutter-sm rounded-md bg-surface-container border border-outline-variant flex flex-col">
                <span className="text-label-sm text-on-surface">Soya Chunks (50g)</span>
                <span className="font-mono text-mono-sm text-primary tabular-nums">26g protein</span>
              </div>
            </div>
          </article>
        )}

        {/* Feature 3 & 4: Bounded AI & Weekly Reports */}
        {showCategory('ai') && (
          <>
            <article
              data-category="ai"
              onClick={() => onNavigate('ai', 'coach')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onNavigate('ai', 'coach');
              }}
              className="feature-card cursor-pointer p-gutter-lg rounded-lg bg-surface-container-low border border-outline-variant hover:border-primary transition-colors duration-state-change flex flex-col gap-gutter-md"
            >
              <header className="flex items-start justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-md">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary-container text-on-primary-container">
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      smart_toy
                    </span>
                  </span>
                  <div className="flex flex-col">
                    <h2 className="font-headline text-title-md text-on-surface">Bounded AI Coach</h2>
                    <span className="text-label-sm text-on-surface-variant">Safety-checked guidance</span>
                  </div>
                </div>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface-container-highest text-primary text-label-sm">
                  AI
                </span>
              </header>
              <p className="text-body-md text-on-surface-variant">
                Explains exercise form and summarises your logged sessions from verified app data—never inventing macros or medical claims.
              </p>
            </article>

            <article
              data-category="ai"
              onClick={() => onNavigate('ai', 'reports')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onNavigate('ai', 'reports');
              }}
              className="feature-card cursor-pointer p-gutter-lg rounded-lg bg-surface-container-low border border-outline-variant hover:border-primary transition-colors duration-state-change flex flex-col gap-gutter-md"
            >
              <header className="flex items-start justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-md">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary-container text-on-primary-container">
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      monitoring
                    </span>
                  </span>
                  <div className="flex flex-col">
                    <h2 className="font-headline text-title-md text-on-surface">Progress &amp; Weekly Reports</h2>
                    <span className="text-label-sm text-on-surface-variant">Opt-in Sunday summary</span>
                  </div>
                </div>
                <span className="font-mono text-mono-sm text-primary tabular-nums">{activeWeeks}</span>
              </header>
              <p className="text-body-md text-on-surface-variant">
                Track weekly workout consistency and receive factual Sunday summaries based strictly on your recorded logs.
              </p>
            </article>
          </>
        )}
      </section>

      {/* All Platform Features Directory (A–G, 75 Modules) */}
      <section className="flex flex-col gap-gutter-md" aria-label="Full Feature Directory">
        <div className="flex items-center justify-between gap-gutter-md">
          <h2 className="font-headline text-headline-md text-on-surface">All Platform Features</h2>
          <span className="font-mono text-mono-sm text-primary tabular-nums">75 Modules</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
        {PLATFORM_MODULES_DIRECTORY.map((group) => (
          <article
            key={group.code}
            className={`p-gutter-lg rounded-lg bg-surface-container-low border ${
              group.isPremium ? 'border-secondary' : 'border-outline-variant'
            } flex flex-col gap-gutter-md`}
          >
            <header className="flex items-center justify-between gap-gutter-sm">
              <h3 className="font-headline text-title-md text-on-surface">{group.title}</h3>
              <span
                className={`font-mono text-mono-sm tabular-nums ${
                  group.code === 'D' || group.isPremium ? 'text-secondary' : 'text-primary'
                }`}
              >
                {group.count}
              </span>
            </header>
            <div className="flex flex-wrap gap-gutter-xs">
              {group.items.map((mod) => (
                <button
                  key={mod.name}
                  type="button"
                  onClick={() => onNavigate(mod.targetTab, mod.subView)}
                  className={`px-gutter-md py-gutter-xs rounded-full border text-label-sm transition-colors duration-state-change ${
                    group.isPremium
                      ? 'bg-secondary-container border-secondary text-on-secondary-container hover:bg-secondary hover:text-on-secondary'
                      : 'bg-surface-container border-outline-variant text-on-surface hover:border-primary hover:text-primary'
                  }`}
                >
                  {mod.name}
                </button>
              ))}
            </div>
          </article>
        ))}
        </div>
      </section>

      {/* Simple Pricing Comparison Card */}
      <section className="p-gutter-lg rounded-lg bg-surface-container border border-outline-variant flex flex-col gap-gutter-md">
        <header className="flex items-center justify-between gap-gutter-md">
          <div className="flex flex-col">
            <h2 className="font-headline text-title-md text-on-surface">Simple Pricing</h2>
            <span className="text-label-sm text-on-surface-variant">Start free, upgrade when ready</span>
          </div>
          <span className="font-mono text-mono-sm text-primary tabular-nums">₹0 · ₹199/mo</span>
        </header>
        <p className="text-body-md text-on-surface-variant">
          Free tier covers workout logging and Indian food search. Premium (₹199/month) unlocks expanded planning and weekly AI summaries.
        </p>
        <footer>
          <button
            type="button"
            onClick={onUpgradePremium}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-full bg-primary text-on-primary font-body text-label-lg transition-colors duration-state-change hover:bg-on-primary-container active:scale-[0.98]"
          >
            <span>
              {state.settings.tier === 'premium'
                ? 'Premium Active — ₹199/mo'
                : 'Start Free — ₹0 (Upgrade ₹199/mo)'}
            </span>
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </footer>
      </section>
    </div>
  );
};
