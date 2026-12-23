import React, { useState } from 'react';
import { FitmindState } from '../store/useFitmindStore';
import { ActivitySession, ActivitySport } from '../types';
import { AuthUser } from './LoginRegisterView';

interface JournalViewProps {
  state: FitmindState;
  authUser: AuthUser;
  onOpenSettings: () => void;
  onToggleKudos: (id: string) => void;
  onRecordSession: (session: Omit<ActivitySession, 'id' | 'kudosCount' | 'comments'>) => void;
}

export const JournalView: React.FC<JournalViewProps> = ({
  state,
  authUser,
  onOpenSettings,
  onToggleKudos,
  onRecordSession,
}) => {
  const [syncing, setSyncing] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [sport, setSport] = useState<ActivitySport>('Run');
  const [distanceKm, setDistanceKm] = useState('3.0');
  const [durationMin, setDurationMin] = useState('25');

  const initials = (authUser.name || 'F')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSync = () => {
    setSyncing(true);
    window.setTimeout(() => setSyncing(false), 600);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const dist = Math.max(0, Number(distanceKm) || 0);
    const dur = Math.max(1, Number(durationMin) || 15);
    const paceMin = dist > 0 ? dur / dist : 0;
    const avgPace =
      dist > 0
        ? `${Math.floor(paceMin)}:${String(Math.round((paceMin % 1) * 60)).padStart(2, '0')} /km`
        : '—';

    onRecordSession({
      title: title.trim() || `${sport} Session`,
      sport,
      timeLabel: 'Today · Just now',
      location: 'Logged on device',
      distanceKm: Number(dist.toFixed(2)),
      durationMin: dur,
      avgPace,
      avgSpeedKmh: dist > 0 ? Number(((dist / dur) * 60).toFixed(1)) : 0,
      elevationM: 0,
      avgHr: 0,
      calories: Math.round(dur * 8),
      moveMinutes: dur,
      heartPoints: Math.round(dur * 0.6),
      relativeEffort: Math.round(dur * 1.4),
      hrZones: { z1: 20, z2: 30, z3: 30, z4: 15, z5: 5 },
      shared: false,
    });

    setTitle('');
    setShowAddForm(false);
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Top Header: Top-Left Settings + Sync & Avatar */}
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

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              aria-label="Sync activity journal"
              onClick={handleSync}
              className={`inline-flex items-center justify-center w-11 h-11 rounded-full hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change ${
                syncing
                  ? 'text-light-primary dark:text-dark-primary animate-spin'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                sync
              </span>
            </button>
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-headline text-label-lg border border-light-primary dark:border-dark-primary shrink-0">
              {initials}
            </span>
          </div>
        </div>

        <h1 className="font-headline text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface">
          Journal
        </h1>
      </header>

      {/* Quick Log Modal/Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-primary dark:border-dark-primary p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              Add Activity to Journal
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Activity title (e.g. Morning Walk)"
            className="w-full min-h-[44px] px-gutter-md rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
          />

          <div className="grid grid-cols-3 gap-gutter-sm">
            <select
              value={sport}
              onChange={(e) => setSport(e.target.value as ActivitySport)}
              className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="Run">Run</option>
              <option value="Walking">Walk</option>
              <option value="Cycling">Cycle</option>
              <option value="Hiking">Hike</option>
              <option value="Swimming">Swim</option>
              <option value="Workout">Workout</option>
            </select>
            <input
              type="number"
              step="0.1"
              min="0"
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value)}
              placeholder="km"
              className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
            <input
              type="number"
              min="1"
              value={durationMin}
              onChange={(e) => setDurationMin(e.target.value)}
              placeholder="min"
              className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg"
          >
            Save to Journal
          </button>
        </form>
      )}

      {/* Day Summary Header: Today */}
      <section className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm pb-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant">
          <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
            Today
          </h2>
          <div className="flex items-center gap-gutter-md">
            <div className="flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="material-symbols-outlined text-label-sm text-light-primary dark:text-dark-primary" aria-hidden="true">
                directions_walk
              </span>
              <span className="text-label-sm tabular-nums">
                {state.stepsToday.toLocaleString('en-IN')} steps
              </span>
            </div>
            <div className="flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="material-symbols-outlined text-label-sm text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                favorite
              </span>
              <span className="text-label-sm tabular-nums">
                {state.heartPointsToday} pts
              </span>
            </div>
          </div>
        </div>

        {state.sessions.length === 0 ? (
          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[32px] text-light-primary dark:text-dark-primary" aria-hidden="true">
              assignment
            </span>
            <p className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              No activities logged yet
            </p>
            <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Tap the + button below to record your first walk, run, ride, or workout.
            </p>
          </div>
        ) : (
          state.sessions.map((session) => (
            <article
              key={session.id}
              className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm"
            >
              <div className="flex items-center justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center gap-gutter-xs text-light-secondary dark:text-dark-secondary">
                    <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
                      directions_run
                    </span>
                    <span className="text-label-sm tabular-nums">
                      {session.timeLabel} · {session.sport}
                    </span>
                  </div>
                  <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {session.title}
                  </h3>
                  <span className="text-body-md tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {session.distanceKm} km · {session.durationMin} min · {session.avgPace}
                  </span>
                </div>
                <svg viewBox="0 0 64 40" className="w-16 h-10 shrink-0" aria-hidden="true">
                  <polyline
                    fill="none"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points="4,32 16,24 24,28 36,12 48,16 60,6"
                    className="stroke-light-secondary dark:stroke-dark-secondary"
                  />
                  <circle cx="4" cy="32" r="2.5" className="fill-light-primary dark:fill-dark-primary" />
                  <circle cx="60" cy="6" r="2.5" className="fill-light-secondary dark:fill-dark-secondary" />
                </svg>
              </div>

              <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container/25 dark:bg-dark-secondary-container/25 text-light-secondary dark:text-dark-secondary text-label-sm tabular-nums">
                  Effort {session.relativeEffort}{session.isPR ? ' · PR' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleKudos(session.id)}
                  className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border text-label-sm transition-colors duration-state-change ${
                    session.likedByMe
                      ? 'bg-light-secondary-container/25 dark:bg-dark-secondary-container/25 border-light-secondary dark:border-dark-secondary text-light-secondary dark:text-dark-secondary'
                      : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
                    thumb_up
                  </span>
                  <span className="tabular-nums">{session.kudosCount} Kudos</span>
                </button>
              </div>
            </article>
          ))
        )}
      </section>

      {/* Floating Action Button (+ Add Journal Entry) */}
      <button
        id="fab-journal-btn"
        type="button"
        aria-label="Add activity to journal"
        onClick={() => setShowAddForm((v) => !v)}
        className="fixed bottom-24 right-4 md:right-8 z-30 inline-flex items-center justify-center w-14 h-14 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest border border-light-outline-variant dark:border-dark-outline-variant text-light-primary dark:text-dark-primary hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
      >
        <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
          {showAddForm ? 'close' : 'add'}
        </span>
      </button>
    </div>
  );
};
