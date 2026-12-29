import React, { useMemo, useState } from 'react';
import { useStepTracker } from '../features/step-tracking';
import { FitmindState } from '../store/useFitmindStore';
import { AuthUser } from './LoginRegisterView';

interface DashboardViewProps {
  state: FitmindState;
  authUser: AuthUser;
  onOpenSettings: () => void;
  onQuickAction: (action: 'meal' | 'bp' | 'weight' | 'activity' | 'workout') => void;
  onOpenBrowse: () => void;
}

const WEEKLY_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  authUser,
  onOpenSettings,
  onQuickAction,
  onOpenBrowse,
}) => {
  const [fabOpen, setFabOpen] = useState(false);
  const [ringInfoOpen, setRingInfoOpen] = useState(false);
  const [quizAnswer, setQuizAnswer] = useState<'none' | 'correct' | 'wrong'>('none');
  const [dismissed, setDismissed] = useState<Record<string, boolean>>({});

  const userProfile = useMemo(
    () => ({ weightKg: 70, heightCm: 170, gender: 'other' as const }),
    []
  );
  const stepTracker = useStepTracker(userProfile);

  const liveSteps = state.stepsToday + stepTracker.steps;
  const liveCalories = Math.round(state.caloriesBurnedToday + stepTracker.caloriesBurned);

  const heartGoal = Math.max(1, state.settings.heartPointsGoal || 40);
  const stepsGoal = Math.max(1, 10000);
  const heartPct = Math.min(1, state.heartPointsToday / heartGoal);
  const stepsPct = Math.min(1, liveSteps / stepsGoal);

  const heartArc = 490;
  const stepsArc = 390;
  const heartOffset = Math.round(heartArc * (1 - heartPct));
  const stepsOffset = Math.round(stepsArc * (1 - stepsPct));

  const distanceKm =
    state.sessions.reduce((sum, s) => sum + s.distanceKm, 0) + stepTracker.distanceKm;
  const totalElevation = state.sessions.reduce((sum, s) => sum + s.elevationM, 0);
  const weeklyEffort = state.sessions.reduce((sum, s) => sum + s.relativeEffort, 0);
  const prCount = state.sessions.filter((s) => s.isPR).length;
  const achievedDays = state.weeklyConsistency.filter((d) => d.active).length;
  const weeklyHeartPts = state.heartPointsToday;
  const weeklyTarget = 150;
  const weeklyTargetPct = Math.min(100, Math.round((weeklyHeartPts / weeklyTarget) * 100));
  const latestPace = state.sessions[0]?.avgPace || '—';

  const initials = (authUser.name || 'F')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Top Header: Top-Left Settings + Right Info & FitMind Avatar */}
      <header className="flex items-center justify-between gap-gutter-sm">
        <button
          id="open-settings-btn"
          type="button"
          aria-label="Open settings"
          onClick={onOpenSettings}
          className="shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            settings
          </span>
        </button>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={onOpenBrowse}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-primary dark:text-dark-primary hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
              school
            </span>
            <span className="text-label-sm">Academy</span>
          </button>
          <button
            type="button"
            aria-label="About Heart Points and Steps"
            onClick={() => setRingInfoOpen((v) => !v)}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              info
            </span>
          </button>
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-headline text-label-lg border border-light-primary dark:border-dark-primary shrink-0">
            {initials}
          </span>
        </div>
      </header>

      {ringInfoOpen && (
        <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-primary dark:border-dark-primary text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Heart Points (outer coral ring) track moderate-to-vigorous activity; Steps (inner cyan ring) track daily movement toward your goal.
        </div>
      )}

      {/* Hero Concentric Activity Rings & Daily Summary */}
      <section className="fade-up fit-card p-gutter-xl flex flex-col items-center gap-gutter-lg relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -left-16 w-48 h-48 rounded-full bg-dark-primary/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -right-16 w-48 h-48 rounded-full bg-dark-secondary/10 blur-3xl"
        />

        <div className="relative w-52 h-52 flex items-center justify-center">
          <svg viewBox="0 0 180 180" className="w-52 h-52 -rotate-90" aria-hidden="true">
            <defs>
              <linearGradient id="heartRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FC4C02" />
                <stop offset="100%" stopColor="#FF8A5B" />
              </linearGradient>
              <linearGradient id="stepsRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#00E5B4" />
                <stop offset="100%" stopColor="#00B4D8" />
              </linearGradient>
            </defs>
            <circle
              cx="90"
              cy="90"
              r="78"
              fill="none"
              strokeWidth="11"
              className="stroke-light-surface-container-high dark:stroke-dark-surface-container-high"
            />
            <circle
              cx="90"
              cy="90"
              r="78"
              fill="none"
              stroke="url(#heartRingGrad)"
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray={heartArc}
              strokeDashoffset={heartOffset}
              className="ring-glow-secondary transition-all duration-surface-enter"
            />
            <circle
              cx="90"
              cy="90"
              r="61"
              fill="none"
              strokeWidth="11"
              className="stroke-light-surface-container-high dark:stroke-dark-surface-container-high"
            />
            <circle
              cx="90"
              cy="90"
              r="61"
              fill="none"
              stroke="url(#stepsRingGrad)"
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray={stepsArc}
              strokeDashoffset={stepsOffset}
              className="ring-glow-primary transition-all duration-surface-enter"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 text-center">
            <span className="font-headline text-display-lg tabular-nums text-light-secondary dark:text-dark-secondary leading-none">
              {state.heartPointsToday}
            </span>
            <span className="text-[11px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Heart Pts
            </span>
            <span className="font-headline text-headline-md tabular-nums text-light-primary dark:text-dark-primary mt-1 leading-none">
              {liveSteps.toLocaleString('en-IN')}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Steps
            </span>
          </div>
        </div>

        {/* 3-Column Metrics Row: Cal, km, Move Min */}
        <div className="w-full grid grid-cols-3 gap-gutter-sm pt-gutter-md border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col items-center gap-0.5 text-center rounded-lg bg-light-surface-container/60 dark:bg-dark-surface-container/60 py-2.5 px-2">
            <span className="font-headline text-headline-md tabular-nums text-light-secondary dark:text-dark-secondary">
              {liveCalories.toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Cal
            </span>
          </div>
          <div className="flex flex-col items-center gap-0.5 text-center rounded-lg bg-light-surface-container/60 dark:bg-dark-surface-container/60 py-2.5 px-2">
            <span className="font-headline text-headline-md tabular-nums text-light-primary dark:text-dark-primary">
              {distanceKm.toFixed(2)}
            </span>
            <span className="text-[11px] uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
              km
            </span>
          </div>
          <div className="flex flex-col items-center gap-0.5 text-center rounded-lg bg-light-surface-container/60 dark:bg-dark-surface-container/60 py-2.5 px-2">
            <span className="font-headline text-headline-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {state.moveMinutesToday}
            </span>
            <span className="text-[11px] uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Move Min
            </span>
          </div>
        </div>

        {/* Live Step Sensor Toggle */}
        <button
          type="button"
          onClick={() =>
            stepTracker.isTracking
              ? stepTracker.stopTracking()
              : void stepTracker.startTracking()
          }
          className={`inline-flex items-center gap-gutter-xs px-gutter-lg min-h-[42px] rounded-full border text-label-sm font-semibold transition-all duration-state-change active:scale-95 ${
            stepTracker.isTracking
              ? 'fit-btn-primary border-transparent'
              : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
          }`}
        >
          <span
            className={`material-symbols-outlined text-label-lg ${stepTracker.isTracking ? 'animate-pulse' : ''}`}
            aria-hidden="true"
          >
            {stepTracker.isTracking ? 'sensors' : 'directions_walk'}
          </span>
          <span>
            {stepTracker.isTracking
              ? `Live · ${stepTracker.paceFormatted}`
              : 'Start Live Step Sensor'}
          </span>
        </button>
      </section>

      {/* Main Cards Grid (1-col phone, 2-col tablet) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
        {/* Card 1: Your daily goals (7-day mini rings) */}
        <section className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                Your daily goals
              </h2>
              <span className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Last 7 days
              </span>
            </div>
            <span className="material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
              chevron_right
            </span>
          </div>

          <div className="flex items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs shrink-0">
              <span className="font-headline text-headline-md tabular-nums text-light-primary dark:text-dark-primary">
                {achievedDays}/7
              </span>
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Achieved
              </span>
            </div>

            <div className="grid grid-cols-7 gap-gutter-xs sm:gap-gutter-sm items-end">
              {state.weeklyConsistency.map((day, i) => (
                <div key={`${day.day}-${i}`} className="flex flex-col items-center gap-gutter-xs">
                  {day.active ? (
                    <span className="material-symbols-outlined text-label-sm text-light-primary dark:text-dark-primary" aria-hidden="true">
                      check
                    </span>
                  ) : (
                    <span className="w-3 h-4" aria-hidden="true" />
                  )}
                  <svg viewBox="0 0 28 28" className="w-7 h-7 -rotate-90" aria-hidden="true">
                    <circle cx="14" cy="14" r="11" fill="none" strokeWidth="2.5" className="stroke-light-surface-container-high dark:stroke-dark-surface-container-high" />
                    {day.moveMin > 0 && (
                      <circle
                        cx="14"
                        cy="14"
                        r="11"
                        fill="none"
                        strokeWidth="2.5"
                        strokeDasharray="69"
                        strokeDashoffset={Math.round(69 * (1 - Math.min(1, day.moveMin / 60)))}
                        strokeLinecap="round"
                        className="stroke-light-secondary dark:stroke-dark-secondary"
                      />
                    )}
                    <circle cx="14" cy="14" r="7" fill="none" strokeWidth="2.5" className="stroke-light-surface-container-high dark:stroke-dark-surface-container-high" />
                    {day.moveMin > 0 && (
                      <circle
                        cx="14"
                        cy="14"
                        r="7"
                        fill="none"
                        strokeWidth="2.5"
                        strokeDasharray="44"
                        strokeDashoffset={Math.round(44 * (1 - Math.min(1, day.moveMin / 60)))}
                        strokeLinecap="round"
                        className="stroke-light-primary dark:stroke-dark-primary"
                      />
                    )}
                  </svg>
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {WEEKLY_DAYS[i] || day.day}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Card 2: Your weekly target */}
        <section className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                Your weekly target
              </h2>
              <span className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Heart Points goal
              </span>
            </div>
            <span className="material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
              chevron_right
            </span>
          </div>

          <div className="grid grid-cols-2 items-center gap-gutter-md">
            <div className="flex items-baseline gap-gutter-xs">
              <span className="font-headline text-headline-md tabular-nums text-light-secondary dark:text-dark-secondary">
                {weeklyHeartPts}
              </span>
              <span className="text-body-md tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                of {weeklyTarget}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
              <div
                style={{ width: `${weeklyTargetPct}%` }}
                className="h-full rounded-full bg-light-secondary dark:bg-dark-secondary transition-all duration-surface-enter"
              />
            </div>
          </div>

          <p className="text-body-md text-pretty text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {weeklyHeartPts >= weeklyTarget
              ? `Great work, ${authUser.name}! Weekly Heart Points goal reached.`
              : `Scoring 150 Heart Points each week supports steady cardiovascular fitness.`}
          </p>
        </section>

        {/* Card 3: Relative Effort */}
        <section className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                Relative Effort
              </h2>
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Weekly training load
              </span>
            </div>
            <span className="shrink-0 px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container/25 dark:bg-dark-secondary-container/25 text-light-secondary dark:text-dark-secondary">
              <span className="text-label-sm tabular-nums">
                {weeklyEffort} · {weeklyEffort > 0 ? 'Active' : 'Ready'}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-3 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Avg Pace
              </span>
              <span className="font-headline text-title-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {latestPace}
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Elev Gain
              </span>
              <span className="font-headline text-title-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {totalElevation} m
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Segment PRs
              </span>
              <span className="font-headline text-title-md tabular-nums text-light-secondary dark:text-dark-secondary">
                {prCount} PRs
              </span>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-gutter-xs h-2">
            <div className="rounded-full bg-light-primary/40 dark:bg-dark-primary/40" />
            <div className="rounded-full bg-light-primary/70 dark:bg-dark-primary/70" />
            <div className="rounded-full bg-light-primary dark:bg-dark-primary" />
            <div className="rounded-full bg-light-secondary/80 dark:bg-dark-secondary/80" />
            <div className="rounded-full bg-light-secondary dark:bg-dark-secondary" />
          </div>
        </section>

        {/* Card 4: Daily Quiz */}
        <section className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs">
              <span className="material-symbols-outlined text-title-md text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                quiz
              </span>
              <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                Daily Quiz
              </h2>
            </div>
            <span className="shrink-0 px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container/25 dark:bg-dark-secondary-container/25 text-light-secondary dark:text-dark-secondary text-label-sm tabular-nums">
              {quizAnswer === 'correct'
                ? 'Done · +10 XP'
                : quizAnswer === 'wrong'
                ? 'Try again'
                : '1 min · +10 XP'}
            </span>
          </div>

          <p className="text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty">
            Which Indian vegetarian food gives ~52g protein per 100g dry weight?
          </p>

          <div className="grid grid-cols-3 gap-gutter-xs">
            {[
              { label: 'Paneer', correct: false },
              { label: 'Soya Chunks', correct: true },
              { label: 'Moong Dal', correct: false },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setQuizAnswer(opt.correct ? 'correct' : 'wrong')}
                className={`min-h-[40px] px-gutter-sm py-gutter-xs rounded-md bg-light-surface-container dark:bg-dark-surface-container border text-center transition-colors duration-state-change text-label-sm text-light-on-surface dark:text-dark-on-surface ${
                  quizAnswer !== 'none' && opt.correct
                    ? 'border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
                    : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {quizAnswer !== 'none' && (
            <p className="text-label-sm text-light-primary dark:text-dark-primary text-pretty">
              Correct! Soya chunks pack ~52g protein per 100g dry weight.
            </p>
          )}
        </section>
      </div>

      {/* Dismissible Background Location Banner */}
      {!dismissed.location && (
        <section className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                Background location is off
              </h2>
              <div className="flex items-center gap-gutter-xs text-light-primary dark:text-dark-primary">
                <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
                  info
                </span>
                <span className="text-label-sm">Tracking preferences</span>
              </div>
            </div>
            <button
              type="button"
              aria-label="Dismiss card"
              onClick={() => setDismissed((d) => ({ ...d, location: true }))}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <p className="text-body-md text-pretty text-light-on-surface-variant dark:text-dark-on-surface-variant">
            FitMind AI can use your location to map your walks, runs and bike rides, and to provide more accurate workout metrics.
          </p>

          <button
            type="button"
            onClick={onOpenSettings}
            className="self-start text-light-primary dark:text-dark-primary text-label-lg"
          >
            Open Settings
          </button>
        </section>
      )}

      {/* TRENDS Section */}
      <section className="flex flex-col gap-gutter-md" aria-label="Trends">
        <h2 className="text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant tracking-wider uppercase">
          Trends
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          {/* Trend 1: Heart Points */}
          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Heart Points
                </h3>
                <span className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Last 7 days
                </span>
              </div>
              <span className="material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                chevron_right
              </span>
            </div>
            <div className="flex items-end justify-between gap-gutter-md">
              <div className="flex flex-col">
                <span className="font-headline text-headline-md tabular-nums text-light-secondary dark:text-dark-secondary">
                  {state.heartPointsToday} pts
                </span>
                <span className="text-label-sm text-light-secondary dark:text-dark-secondary">
                  Today
                </span>
              </div>
              <div className="grid grid-cols-7 gap-gutter-xs items-end h-12">
                {state.weeklyConsistency.map((bar, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-1 justify-end h-full">
                    <span
                      style={{ height: `${Math.max(4, Math.min(36, Math.round((bar.moveMin / 60) * 36)))}px` }}
                      className="w-2.5 rounded-t-sm bg-light-secondary dark:bg-dark-secondary"
                    />
                    <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {WEEKLY_DAYS[idx]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Trend 2: Steps */}
          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Steps
                </h3>
                <span className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Last 7 days
                </span>
              </div>
              <span className="material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                chevron_right
              </span>
            </div>
            <div className="flex items-end justify-between gap-gutter-md">
              <div className="flex flex-col">
                <span className="font-headline text-headline-md tabular-nums text-light-primary dark:text-dark-primary">
                  {state.stepsToday.toLocaleString('en-IN')}
                </span>
                <span className="text-label-sm text-light-primary dark:text-dark-primary">
                  Today
                </span>
              </div>
              <div className="grid grid-cols-7 gap-gutter-xs items-end h-12">
                {state.weeklyConsistency.map((bar, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-1 justify-end h-full">
                    <span
                      style={{ height: `${Math.max(4, Math.min(36, Math.round((bar.moveMin / 60) * 36)))}px` }}
                      className="w-2.5 rounded-t-sm bg-light-primary dark:bg-dark-primary"
                    />
                    <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {WEEKLY_DAYS[idx]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Trend 3: Energy expended */}
          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Energy expended
                </h3>
                <span className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Last 7 days
                </span>
              </div>
              <span className="material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                chevron_right
              </span>
            </div>
            <div className="flex items-end justify-between gap-gutter-md">
              <div className="flex flex-col">
                <span className="font-headline text-headline-md tabular-nums text-light-primary dark:text-dark-primary">
                  {state.caloriesBurnedToday.toLocaleString('en-IN')} Cal
                </span>
                <span className="text-label-sm text-light-primary dark:text-dark-primary">
                  Today
                </span>
              </div>
              <div className="grid grid-cols-7 gap-gutter-xs items-end h-12">
                {state.weeklyConsistency.map((bar, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-1 justify-end h-full">
                    <span
                      style={{ height: `${Math.max(4, Math.min(36, Math.round((bar.moveMin / 60) * 36)))}px` }}
                      className="w-2.5 rounded-t-sm bg-light-primary dark:bg-dark-primary"
                    />
                    <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {WEEKLY_DAYS[idx]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DISCOVER Section */}
      <section className="flex flex-col gap-gutter-md" aria-label="Discover">
        <h2 className="text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant tracking-wider uppercase">
          Discover
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {!dismissed.welcome && (
            <article className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-start justify-between gap-gutter-md">
                <div>
                  <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                    A simple way to stay healthy
                  </h3>
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Welcome to FitMind AI
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={() => setDismissed((d) => ({ ...d, welcome: true }))}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
                </button>
              </div>
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Heart Points help you see which activities support your fitness goals against weekly activity targets.
              </p>
            </article>
          )}
          {!dismissed.sleep && (
            <article className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-start justify-between gap-gutter-md">
                <div>
                  <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Your sleep in FitMind
                  </h3>
                  <span className="text-label-sm text-light-primary dark:text-dark-primary">
                    Recovery &amp; Sleep Guide
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={() => setDismissed((d) => ({ ...d, sleep: true }))}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
                </button>
              </div>
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Once you connect a sleep tracking app or wearable, you&apos;ll start seeing sleep data after the first night.
              </p>
            </article>
          )}
        </div>
      </section>

      {/* Speed-Dial Scrim */}
      {fabOpen && (
        <div
          className="fixed inset-0 z-30 bg-dark-surface-container-lowest/80"
          onClick={() => setFabOpen(false)}
        />
      )}

      {/* Floating Animated Speed-Dial (+ Quick Actions) */}
      <div className="fixed bottom-24 right-4 md:right-8 z-40 flex flex-col items-end gap-gutter-md pointer-events-none">
        {fabOpen && (
          <div className="flex flex-col items-end gap-gutter-sm pointer-events-auto">
            {[
              { id: 'meal' as const, label: 'Log Indian meal', icon: 'restaurant', color: 'text-light-secondary dark:text-dark-secondary' },
              { id: 'bp' as const, label: 'Add blood pressure', icon: 'monitor_heart', color: 'text-light-primary dark:text-dark-primary' },
              { id: 'weight' as const, label: 'Add weight', icon: 'monitor_weight', color: 'text-light-primary dark:text-dark-primary' },
              { id: 'activity' as const, label: 'Add activity', icon: 'edit', color: 'text-light-primary dark:text-dark-primary' },
              { id: 'workout' as const, label: 'Track workout', icon: 'directions_run', color: 'text-light-primary dark:text-dark-primary' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onQuickAction(item.id);
                  setFabOpen(false);
                }}
                className="flex items-center gap-gutter-sm"
              >
                <span className="text-label-lg text-dark-on-surface bg-dark-surface-container-low px-gutter-md py-gutter-xs rounded-full border border-dark-outline-variant">
                  {item.label}
                </span>
                <span
                  className={`inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant ${item.color}`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {item.icon}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}

        <button
          id="fab-add-btn"
          type="button"
          aria-expanded={fabOpen}
          aria-label="Open quick actions"
          onClick={() => setFabOpen((v) => !v)}
          className="pointer-events-auto inline-flex items-center justify-center w-14 h-14 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-transform duration-state-change active:scale-95"
        >
          <svg
            viewBox="0 0 24 24"
            className={`w-7 h-7 transition-transform duration-surface-enter ${fabOpen ? 'rotate-45' : ''}`}
            aria-hidden="true"
          >
            <rect x="10.5" y="3" width="3" height="9" rx="1" className="fill-strava-coral" />
            <rect x="12" y="10.5" width="9" height="3" rx="1" className="fill-electric-cyan" />
            <rect x="10.5" y="12" width="3" height="9" rx="1" className="fill-light-primary dark:fill-dark-primary" />
            <rect x="3" y="10.5" width="9" height="3" rx="1" className="fill-light-secondary dark:fill-dark-secondary" />
          </svg>
        </button>
      </div>
    </div>
  );
};
