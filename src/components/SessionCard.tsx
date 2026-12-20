import React, { useState } from 'react';
import { ActivitySession } from '../types';

interface SessionCardProps {
  session: ActivitySession;
  showSocialActions?: boolean;
  onToggleKudos?: (id: string) => void;
  onAddComment?: (id: string, text: string) => void;
  onToggleShare?: (id: string) => void;
}

const SPORT_ICON: Record<ActivitySession['sport'], string> = {
  Run: 'directions_run',
  Cycling: 'directions_bike',
  Walking: 'directions_walk',
  Hiking: 'hiking',
  Swimming: 'pool',
  Workout: 'fitness_center',
};

export const SessionCard: React.FC<SessionCardProps> = ({
  session,
  showSocialActions = false,
  onToggleKudos,
  onAddComment,
  onToggleShare,
}) => {
  const [commentInput, setCommentInput] = useState('');
  const [commentsOpen, setCommentsOpen] = useState(false);

  const z4z5Total = session.hrZones.z4 + session.hrZones.z5;
  const peakDurationMin = Math.max(1, Math.round((session.durationMin * z4z5Total) / 100));

  return (
    <article
      data-component-id="card-elevated"
      data-component-type="card"
      data-component-variant="elevated"
      className="feature-card p-gutter-lg rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-secondary-container text-on-secondary-container">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {SPORT_ICON[session.sport]}
            </span>
          </span>
          <div className="flex flex-col">
            <h2 className="font-headline text-title-md text-on-surface">{session.title}</h2>
            <span className="text-label-sm text-on-surface-variant">
              {session.timeLabel} · {session.location}
            </span>
          </div>
        </div>
        {session.isPR ? (
          <span className="px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container text-label-sm shrink-0">
            PR Effort
          </span>
        ) : (
          <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface-container-highest text-primary text-label-sm shrink-0">
            {session.sport}
          </span>
        )}
      </header>

      {/* Strava-style 3-Column Telemetry Split */}
      <div className="grid grid-cols-3 gap-gutter-sm p-gutter-md rounded-md bg-surface-container border border-outline-variant">
        <div className="flex flex-col">
          <span className="text-label-sm text-on-surface-variant">Distance</span>
          <span className="font-mono text-mono-sm text-on-surface tabular-nums">
            {session.distanceKm.toFixed(2)} km
          </span>
        </div>
        <div className="flex flex-col border-l border-outline-variant pl-gutter-sm">
          <span className="text-label-sm text-on-surface-variant">Avg Pace</span>
          <span className="font-mono text-mono-sm text-primary tabular-nums">{session.avgPace}</span>
        </div>
        <div className="flex flex-col border-l border-outline-variant pl-gutter-sm">
          <span className="text-label-sm text-on-surface-variant">Avg HR</span>
          <span className="font-mono text-mono-sm text-secondary tabular-nums">{session.avgHr} bpm</span>
        </div>
      </div>

      {/* Heart-Rate Zone Split */}
      <div className="flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between">
          <span className="text-label-sm text-on-surface-variant">
            Heart-Rate Zone Split{session.segmentName ? ` · ${session.segmentName}` : ''}
          </span>
          <span className="font-mono text-mono-sm text-secondary tabular-nums">
            Z4 Peak · {peakDurationMin}m
          </span>
        </div>
        <div
          className="flex gap-gutter-xs h-2.5 rounded-full overflow-hidden"
          aria-label="Heart rate zones Z1 to Z5"
        >
          <div style={{ width: `${Math.max(8, session.hrZones.z1)}%` }} className="bg-primary/40 rounded-l-full" />
          <div style={{ width: `${Math.max(8, session.hrZones.z2)}%` }} className="bg-primary/70" />
          <div style={{ width: `${Math.max(8, session.hrZones.z3)}%` }} className="bg-primary" />
          <div style={{ width: `${Math.max(8, session.hrZones.z4)}%` }} className="bg-secondary/80" />
          <div style={{ width: `${Math.max(8, session.hrZones.z5)}%` }} className="bg-secondary rounded-r-full" />
        </div>
      </div>

      {showSocialActions && (
        <div className="pt-gutter-sm border-t border-outline-variant flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => onToggleKudos?.(session.id)}
                className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border text-label-sm transition-colors duration-state-change ${
                  session.likedByMe
                    ? 'bg-secondary-container border-secondary text-on-secondary-container'
                    : 'bg-surface-container border-outline-variant text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                  thumb_up
                </span>
                <span className="font-mono tabular-nums">{session.kudosCount} Kudos</span>
              </button>
              <button
                type="button"
                onClick={() => setCommentsOpen((v) => !v)}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface text-label-sm transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                  chat_bubble
                </span>
                <span className="font-mono tabular-nums">{session.comments.length}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => onToggleShare?.(session.id)}
              className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border text-label-sm transition-colors duration-state-change ${
                session.shared
                  ? 'bg-primary-container border-primary text-on-primary-container'
                  : 'bg-surface-container border-outline-variant text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                share
              </span>
              <span>{session.shared ? 'Shared' : 'Share'}</span>
            </button>
          </div>

          {commentsOpen && (
            <div className="flex flex-col gap-gutter-xs p-gutter-sm rounded-md bg-surface-container border border-outline-variant">
              {session.comments.map((c) => (
                <div key={c.id} className="text-label-sm text-on-surface-variant">
                  <span className="text-on-surface font-semibold">{c.author}: </span>
                  {c.text}
                </div>
              ))}
              <form
                className="flex gap-gutter-xs mt-gutter-xs"
                onSubmit={(e) => {
                  e.preventDefault();
                  onAddComment?.(session.id, commentInput);
                  setCommentInput('');
                }}
              >
                <input
                  type="text"
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Add comment..."
                  className="flex-1 rounded-full bg-surface-container-low border border-outline-variant px-gutter-md py-gutter-xs text-label-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  className="px-gutter-md py-gutter-xs rounded-full bg-primary text-on-primary text-label-sm"
                >
                  Post
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </article>
  );
};
