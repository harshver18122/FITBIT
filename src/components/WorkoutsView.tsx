import React, { useEffect, useState } from 'react';
import { WORKOUT_SPLITS } from '../data/fitmindData';
import { FitmindState } from '../store/useFitmindStore';
import { WorkoutExerciseLog } from '../types';

interface WorkoutsViewProps {
  state: FitmindState;
  initialSubView?: string;
  onLogWorkoutExercise: (entry: Omit<WorkoutExerciseLog, 'id' | 'loggedAt'>) => void;
}

export const WorkoutsView: React.FC<WorkoutsViewProps> = ({
  state,
  initialSubView,
  onLogWorkoutExercise,
}) => {
  const [subTab, setSubTab] = useState<'tracker' | 'analytics'>(
    initialSubView === 'analytics' ? 'analytics' : 'tracker'
  );
  const [split, setSplit] = useState<'Beginner' | 'Intermediate'>('Beginner');
  const [selectedExercise, setSelectedExercise] = useState(
    WORKOUT_SPLITS.Beginner.exercises[0].name
  );
  const [sets, setSets] = useState(3);
  const [reps, setReps] = useState(10);
  const [loadKg, setLoadKg] = useState(15);
  const [effort, setEffort] = useState<WorkoutExerciseLog['effort']>('Moderate');
  const [statsPeriod, setStatsPeriod] = useState<'Weekly' | 'Monthly' | 'Yearly'>('Weekly');

  useEffect(() => {
    if (initialSubView === 'analytics') setSubTab('analytics');
  }, [initialSubView]);

  const activeSplitData = WORKOUT_SPLITS[split];
  const activeExerciseObj =
    activeSplitData.exercises.find((e) => e.name === selectedExercise) ||
    activeSplitData.exercises[0];

  const handleSelectSplit = (nextSplit: 'Beginner' | 'Intermediate') => {
    setSplit(nextSplit);
    const first = WORKOUT_SPLITS[nextSplit].exercises[0];
    setSelectedExercise(first.name);
    setSets(first.defaultSets);
    setReps(first.defaultReps);
    setLoadKg(first.defaultKg);
  };

  const handleSelectExercise = (name: string) => {
    setSelectedExercise(name);
    const found = activeSplitData.exercises.find((e) => e.name === name);
    if (found) {
      setSets(found.defaultSets);
      setReps(found.defaultReps);
      setLoadKg(found.defaultKg);
    }
  };

  // Performance Analytics Calculations (Category B: 15 Modules)
  const totalDistance = state.sessions.reduce((sum, s) => sum + s.distanceKm, 0);
  const totalDuration = state.sessions.reduce((sum, s) => sum + s.durationMin, 0);
  const totalElevation = state.sessions.reduce((sum, s) => sum + s.elevationM, 0);
  const totalRelativeEffort = state.sessions.reduce((sum, s) => sum + s.relativeEffort, 0);
  const periodMultiplier = statsPeriod === 'Weekly' ? 1 : statsPeriod === 'Monthly' ? 4 : 46;

  return (
    <div className="flex flex-col gap-gutter-xl">
      <div className="flex items-center gap-gutter-sm">
        <button
          type="button"
          onClick={() => setSubTab('tracker')}
          className={`flex-1 min-h-[40px] rounded-full text-label-sm transition-colors duration-state-change ${
            subTab === 'tracker'
              ? 'bg-primary text-on-primary'
              : 'bg-surface-container-low border border-outline-variant text-on-surface-variant'
          }`}
        >
          Workout Tracker
        </button>
        <button
          type="button"
          onClick={() => setSubTab('analytics')}
          className={`flex-1 min-h-[40px] rounded-full text-label-sm transition-colors duration-state-change ${
            subTab === 'analytics'
              ? 'bg-primary text-on-primary'
              : 'bg-surface-container-low border border-outline-variant text-on-surface-variant'
          }`}
        >
          Performance Analytics
        </button>
      </div>

      {subTab === 'tracker' ? (
        <>
          <article className="p-gutter-lg rounded-lg bg-surface-container-low border border-primary flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-title-md text-on-surface">Workout Tracker</h2>
                <span className="text-label-sm text-on-surface-variant">
                  Beginner &amp; Intermediate splits · Sets, reps, load &amp; effort
                </span>
              </div>
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface-container-highest text-primary text-label-sm">
                Core
              </span>
            </header>

            {/* Split Picker */}
            <div className="grid grid-cols-2 gap-gutter-sm">
              {(['Beginner', 'Intermediate'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSelectSplit(s)}
                  className={`min-h-[40px] rounded-md border text-label-sm transition-colors duration-state-change ${
                    split === s
                      ? 'bg-primary-container border-primary text-on-primary-container'
                      : 'bg-surface-container border-outline-variant text-on-surface-variant'
                  }`}
                >
                  {s} Split
                </button>
              ))}
            </div>

            <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant">
              <p className="text-label-sm text-on-surface font-semibold">{activeSplitData.title}</p>
              <p className="text-label-sm text-on-surface-variant">{activeSplitData.focus}</p>
            </div>

            {/* Exercise Select */}
            <div className="flex flex-col gap-gutter-xs">
              <label className="text-label-sm text-on-surface-variant">Select Exercise</label>
              <select
                value={selectedExercise}
                onChange={(e) => handleSelectExercise(e.target.value)}
                className="w-full rounded-md bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm text-body-md text-on-surface focus:outline-none focus:border-primary"
              >
                {activeSplitData.exercises.map((ex) => (
                  <option key={ex.name} value={ex.name}>
                    {ex.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Sets / Reps / Load */}
            <div className="grid grid-cols-3 gap-gutter-sm">
              <label className="flex flex-col gap-gutter-xs">
                <span className="text-label-sm text-on-surface-variant">Sets</span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={sets}
                  onChange={(e) => setSets(Number(e.target.value) || 1)}
                  className="rounded-md bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface tabular-nums focus:outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="text-label-sm text-on-surface-variant">Reps</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={reps}
                  onChange={(e) => setReps(Number(e.target.value) || 1)}
                  className="rounded-md bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface tabular-nums focus:outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="text-label-sm text-on-surface-variant">Load (kg)</span>
                <input
                  type="number"
                  min={0}
                  max={250}
                  step={2.5}
                  value={loadKg}
                  onChange={(e) => setLoadKg(Number(e.target.value) || 0)}
                  className="rounded-md bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface tabular-nums focus:outline-none focus:border-primary"
                />
              </label>
            </div>

            {/* Effort */}
            <div className="flex flex-col gap-gutter-xs">
              <span className="text-label-sm text-on-surface-variant">Session Effort</span>
              <div className="grid grid-cols-4 gap-gutter-xs">
                {(['Easy', 'Moderate', 'Hard', 'PR Effort'] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setEffort(level)}
                    className={`py-gutter-xs px-gutter-xs rounded-full border text-label-sm ${
                      effort === level
                        ? 'bg-secondary-container border-secondary text-on-secondary-container'
                        : 'bg-surface-container border-outline-variant text-on-surface-variant'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {/* Bounded Form Cue */}
            <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex items-start gap-gutter-sm">
              <span className="material-symbols-outlined text-primary text-title-md shrink-0" aria-hidden="true">
                auto_awesome
              </span>
              <p className="text-label-sm text-on-surface-variant">
                Form Cue: {activeExerciseObj.formCue}
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                onLogWorkoutExercise({
                  split,
                  name: activeExerciseObj.name,
                  sets,
                  reps,
                  loadKg,
                  effort,
                  formCue: activeExerciseObj.formCue,
                })
              }
              className="w-full min-h-[48px] rounded-full bg-primary text-on-primary text-label-lg hover:bg-on-primary-container transition-colors duration-state-change"
            >
              Log Exercise (+10 Move Mins)
            </button>
          </article>

          {/* Training Log */}
          <section className="flex flex-col gap-gutter-sm">
            <h3 className="font-headline text-headline-md text-on-surface">Training Log</h3>
            {state.workoutLogs.map((log) => (
              <div
                key={log.id}
                className="p-gutter-md rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-gutter-sm"
              >
                <div className="flex flex-col">
                  <span className="text-label-lg text-on-surface">{log.name}</span>
                  <span className="text-label-sm text-on-surface-variant">
                    {log.split} · {log.effort} · {log.loggedAt}
                  </span>
                </div>
                <span className="font-mono text-mono-sm text-primary tabular-nums">
                  {log.sets} × {log.reps} · {log.loadKg} kg
                </span>
              </div>
            ))}
          </section>
        </>
      ) : (
        /* Category B: Performance Analytics (15 Modules) */
        <section className="flex flex-col gap-gutter-md">
          <div className="flex items-center gap-gutter-xs">
            {(['Weekly', 'Monthly', 'Yearly'] as const).map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setStatsPeriod(period)}
                className={`flex-1 min-h-[36px] rounded-full text-label-sm ${
                  statsPeriod === period
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low border border-outline-variant text-on-surface-variant'
                }`}
              >
                {period} Stats
              </button>
            ))}
          </div>

          {/* Training Load, Fitness & Freshness, Relative Effort */}
          <article className="p-gutter-lg rounded-lg bg-surface-container-low border border-primary flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between">
              <div>
                <h2 className="font-headline text-title-md text-on-surface">
                  Fitness, Freshness &amp; Training Load
                </h2>
                <span className="text-label-sm text-on-surface-variant">
                  {statsPeriod} Activity Statistics &amp; Performance Trends
                </span>
              </div>
              <span className="font-mono text-mono-sm text-secondary tabular-nums">
                Effort {totalRelativeEffort * periodMultiplier}
              </span>
            </header>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex flex-col">
                <span className="text-label-sm text-on-surface-variant">Total Distance</span>
                <span className="font-mono text-mono-lg text-primary tabular-nums">
                  {(totalDistance * periodMultiplier).toFixed(1)} km
                </span>
              </div>
              <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex flex-col">
                <span className="text-label-sm text-on-surface-variant">Active Duration</span>
                <span className="font-mono text-mono-lg text-on-surface tabular-nums">
                  {totalDuration * periodMultiplier}m
                </span>
              </div>
              <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex flex-col">
                <span className="text-label-sm text-on-surface-variant">Elevation Gain</span>
                <span className="font-mono text-mono-lg text-secondary tabular-nums">
                  {totalElevation * periodMultiplier}m
                </span>
              </div>
              <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex flex-col">
                <span className="text-label-sm text-on-surface-variant">Sessions Logged</span>
                <span className="font-mono text-mono-lg text-primary tabular-nums">
                  {state.sessions.length}
                </span>
              </div>
            </div>

            {/* Pace, Speed & Elevation Trend Bars */}
            <div className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-outline-variant">
              <div className="flex items-center justify-between text-label-sm">
                <span className="text-on-surface-variant">Pace &amp; Speed Analysis</span>
                <span className="font-mono text-primary tabular-nums">
                  {state.sessions[0]
                    ? `Latest ${state.sessions[0].avgPace} · ${state.sessions[0].avgSpeedKmh} km/h`
                    : 'No sessions yet'}
                </span>
              </div>
              {state.sessions.length > 0 && (
                <div className="grid grid-cols-6 gap-gutter-xs items-end h-14">
                  {state.sessions.slice(0, 6).map((s) => (
                    <div key={s.id} className="flex flex-col items-center gap-gutter-xs">
                      <div
                        style={{ height: `${Math.max(10, Math.min(44, Math.round(s.durationMin)))}px` }}
                        className="w-full rounded-sm bg-primary/80"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </article>

          {/* Personal Records & Segment Performance */}
          <article className="p-gutter-lg rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-sm">
            <h3 className="font-headline text-title-md text-on-surface">
              Personal Records &amp; Segment Performance
            </h3>
            {state.sessions.length === 0 && state.workoutLogs.length === 0 ? (
              <p className="text-body-md text-on-surface-variant">
                Log workouts or record activities to track your personal records.
              </p>
            ) : (
              <>
                {state.sessions.filter((s) => s.isPR).slice(0, 2).map((s) => (
                  <div
                    key={s.id}
                    className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex items-center justify-between"
                  >
                    <div>
                      <p className="text-label-lg text-on-surface">{s.title}</p>
                      <span className="text-label-sm text-on-surface-variant">{s.segmentName || s.location}</span>
                    </div>
                    <span className="font-mono text-mono-sm text-secondary tabular-nums">
                      {s.distanceKm} km · PR
                    </span>
                  </div>
                ))}
                {state.workoutLogs.slice(0, 2).map((w) => (
                  <div
                    key={w.id}
                    className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex items-center justify-between"
                  >
                    <div>
                      <p className="text-label-lg text-on-surface">{w.name}</p>
                      <span className="text-label-sm text-on-surface-variant">Strength Log</span>
                    </div>
                    <span className="font-mono text-mono-sm text-primary tabular-nums">
                      {w.loadKg} kg × {w.reps}
                    </span>
                  </div>
                ))}
              </>
            )}
          </article>

          {/* Activity History */}
          <article className="p-gutter-lg rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-sm">
            <h3 className="font-headline text-title-md text-on-surface">Activity History</h3>
            {state.sessions.length === 0 ? (
              <p className="text-body-md text-on-surface-variant">No activities recorded yet.</p>
            ) : (
              state.sessions.map((s) => (
                <div
                  key={s.id}
                  className="p-gutter-sm rounded-md bg-surface-container border border-outline-variant flex items-center justify-between"
                >
                  <div>
                    <p className="text-label-sm text-on-surface">{s.title}</p>
                    <span className="text-label-sm text-on-surface-variant">
                      {s.timeLabel} · {s.elevationM}m elev
                    </span>
                  </div>
                  <span className="font-mono text-mono-sm text-primary tabular-nums">
                    {s.distanceKm} km · {s.avgPace}
                  </span>
                </div>
              ))
            )}
          </article>
        </section>
      )}
    </div>
  );
};
