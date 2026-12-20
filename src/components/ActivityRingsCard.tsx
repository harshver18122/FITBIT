import React from 'react';

interface ActivityRingsCardProps {
  moveMinutesToday: number;
  moveGoalMin: number;
  heartPointsToday: number;
  heartPointsGoal: number;
  stepsToday: number;
  caloriesBurnedToday: number;
  weeklyConsistency: { day: string; moveMin: number; active: boolean }[];
  onQuickAdd15: () => void;
  onOpenLiveTracker?: () => void;
}

export const ActivityRingsCard: React.FC<ActivityRingsCardProps> = ({
  moveMinutesToday,
  moveGoalMin,
  heartPointsToday,
  heartPointsGoal,
  stepsToday,
  caloriesBurnedToday,
  weeklyConsistency,
  onQuickAdd15,
  onOpenLiveTracker,
}) => {
  const moveCircumference = 263.89;
  const heartCircumference = 188.5;

  const moveProgress = Math.min(1, moveMinutesToday / Math.max(1, moveGoalMin));
  const heartProgress = Math.min(1, heartPointsToday / Math.max(1, heartPointsGoal));

  const moveOffset = moveCircumference * (1 - moveProgress);
  const heartOffset = heartCircumference * (1 - heartProgress);

  const activeDaysCount = weeklyConsistency.filter((d) => d.active).length;
  const remainingMove = Math.max(0, moveGoalMin - moveMinutesToday);

  return (
    <article
      data-category="tracker"
      data-component-id="card-elevated"
      data-component-type="card"
      data-component-variant="elevated"
      className="feature-card p-gutter-lg rounded-lg bg-surface-container-low border border-primary flex flex-col gap-gutter-lg"
    >
      <header className="flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary text-on-primary">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              ecg_heart
            </span>
          </span>
          <div className="flex flex-col">
            <h2 className="font-headline text-title-md text-on-surface">FITMIND AI Tracker</h2>
            <span className="text-label-sm text-on-surface-variant">Daily Move &amp; Heart Points</span>
          </div>
        </div>
        <div className="flex items-center gap-gutter-xs">
          {onOpenLiveTracker && (
            <button
              type="button"
              onClick={onOpenLiveTracker}
              className="inline-flex items-center gap-gutter-xs min-h-[36px] px-gutter-md rounded-full bg-surface-container border border-outline-variant text-on-surface text-label-sm hover:bg-surface-container-high transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-label-lg text-secondary" aria-hidden="true">
                radio_button_checked
              </span>
              <span>Record</span>
            </button>
          )}
          <button
            id="log-quick-workout-btn"
            type="button"
            onClick={onQuickAdd15}
            className="inline-flex items-center gap-gutter-xs min-h-[36px] px-gutter-md rounded-full bg-primary-container text-on-primary-container text-label-sm hover:bg-primary hover:text-on-primary transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
              add
            </span>
            <span>+15m</span>
          </button>
        </div>
      </header>

      {/* Dual Concentric Activity Rings + Live Metrics */}
      <div className="grid grid-cols-[112px_1fr] items-center gap-gutter-lg">
        <div className="relative w-28 h-28 flex items-center justify-center">
          <svg viewBox="0 0 100 100" className="w-28 h-28 -rotate-90" aria-hidden="true">
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              className="text-surface-container-highest"
            />
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={moveCircumference}
              strokeDashoffset={moveOffset.toFixed(2)}
              className="text-primary transition-all duration-surface-enter"
            />
            <circle
              cx="50"
              cy="50"
              r="30"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              className="text-surface-container-highest"
            />
            <circle
              cx="50"
              cy="50"
              r="30"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={heartCircumference}
              strokeDashoffset={heartOffset.toFixed(2)}
              className="text-secondary transition-all duration-surface-enter"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono text-mono-sm text-on-surface tabular-nums">
              {moveMinutesToday}m
            </span>
            <span className="text-label-sm text-on-surface-variant">Move</span>
          </div>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="text-label-sm text-on-surface-variant">Move Mins</span>
            <span className="font-mono text-mono-sm text-primary tabular-nums">
              {moveMinutesToday} / {moveGoalMin}m
            </span>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="text-label-sm text-on-surface-variant">Heart Pts</span>
            <span className="font-mono text-mono-sm text-secondary tabular-nums">
              {heartPointsToday} / {heartPointsGoal} pts
            </span>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="text-label-sm text-on-surface-variant">Steps Today</span>
            <span className="font-mono text-mono-sm text-on-surface tabular-nums">
              {stepsToday.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="text-label-sm text-on-surface-variant">Burned</span>
            <span className="font-mono text-mono-sm text-on-surface tabular-nums">
              {caloriesBurnedToday} kcal
            </span>
          </div>
        </div>
      </div>

      {/* 7-Day Consistency Bar Strip */}
      <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
        <div className="flex items-center justify-between">
          <span className="text-label-sm text-on-surface-variant">7-Day Consistency</span>
          <span className="font-mono text-mono-sm text-primary tabular-nums">
            {activeDaysCount} / 7 days
          </span>
        </div>
        <div className="grid grid-cols-7 gap-gutter-xs items-end h-12" aria-label="Weekly activity bars">
          {weeklyConsistency.map((bar, idx) => {
            const heightPx = Math.max(8, Math.min(32, Math.round((bar.moveMin / 70) * 32)));
            return (
              <div key={`${bar.day}-${idx}`} className="flex flex-col items-center gap-gutter-xs">
                <div
                  style={{ height: `${heightPx}px` }}
                  className={`w-full rounded-sm transition-all duration-surface-enter ${
                    bar.active ? 'bg-primary' : 'bg-surface-container-highest'
                  }`}
                  title={`${bar.day}: ${bar.moveMin}m`}
                />
                <span
                  className={`text-label-sm ${
                    idx === weeklyConsistency.length - 1 ? 'text-on-surface' : 'text-on-surface-variant'
                  }`}
                >
                  {bar.day}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bounded AI Tracker Summary */}
      <div className="p-gutter-md rounded-md bg-surface-container-low border border-outline-variant flex items-start gap-gutter-sm">
        <span className="material-symbols-outlined text-primary text-title-md shrink-0" aria-hidden="true">
          auto_awesome
        </span>
        <p className="text-label-sm text-on-surface-variant">
          {remainingMove > 0
            ? `AI Summary: ${remainingMove} move minutes left to hit your ${moveGoalMin}m daily goal. Logged activity only; not medical advice.`
            : `AI Summary: Daily ${moveGoalMin}m move goal achieved (${moveMinutesToday}m logged). Logged activity only; not medical advice.`}
        </p>
      </div>
    </article>
  );
};
