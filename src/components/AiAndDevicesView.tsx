import React, { useEffect, useState } from 'react';
import { WORKOUT_SPLITS } from '../data/fitmindData';
import { FitmindState } from '../store/useFitmindStore';

interface AiAndDevicesViewProps {
  state: FitmindState;
  initialSubView?: string;
  onToggleWearable: (deviceId: string) => void;
  onSyncAllWearables: () => void;
  onTogglePremium: () => void;
  onToggleSundayReport: () => void;
}

export const AiAndDevicesView: React.FC<AiAndDevicesViewProps> = ({
  state,
  initialSubView,
  onToggleWearable,
  onSyncAllWearables,
  onTogglePremium,
  onToggleSundayReport,
}) => {
  const [subTab, setSubTab] = useState<'coach' | 'wearables' | 'premium'>(
    initialSubView === 'wearables'
      ? 'wearables'
      : initialSubView === 'premium'
      ? 'premium'
      : 'coach'
  );
  const [promptInput, setPromptInput] = useState('');
  const [messages, setMessages] = useState<{ role: 'ai' | 'user'; text: string }[]>([
    {
      role: 'ai',
      text: 'Bounded AI Coach ready. I only summarise your recorded workouts, activity sessions, and verified Indian food logs—never inventing macros or medical claims.',
    },
  ]);

  useEffect(() => {
    if (initialSubView === 'wearables') setSubTab('wearables');
    else if (initialSubView === 'premium') setSubTab('premium');
    else if (initialSubView === 'coach' || initialSubView === 'reports') setSubTab('coach');
  }, [initialSubView]);

  const totalProtein = state.loggedMeals.reduce((acc, m) => acc + m.proteinG, 0);
  const totalMealCal = state.loggedMeals.reduce((acc, m) => acc + m.calories, 0);
  const activeDays = state.weeklyConsistency.filter((d) => d.active).length;

  const generateBoundedReply = (question: string) => {
    const q = question.toLowerCase();
    const allExercises = [...WORKOUT_SPLITS.Beginner.exercises, ...WORKOUT_SPLITS.Intermediate.exercises];
    const matchedEx = allExercises.find((ex) =>
      q.includes(ex.name.toLowerCase().split(' ')[0]) || q.includes(ex.name.toLowerCase())
    );

    if (matchedEx) {
      return `Exercise Form (${matchedEx.name}): ${matchedEx.formCue} (Default target: ${matchedEx.defaultSets} × ${matchedEx.defaultReps} at ${matchedEx.defaultKg} kg). Logged guidance only; not medical advice.`;
    }
    if (q.includes('food') || q.includes('protein') || q.includes('macro') || q.includes('meal')) {
      return `Verified Nutrition Summary: You have logged ${state.loggedMeals.length} meals today totaling ${totalProtein}g protein and ${totalMealCal} kcal (Daily protein goal: ${state.settings.dailyProteinGoalG}g).`;
    }
    if (q.includes('summary') || q.includes('week') || q.includes('session') || q.includes('progress')) {
      const latest = state.sessions[0];
      return `Session Summary: ${state.moveMinutesToday}/${state.settings.moveGoalMin} Move mins today, ${state.heartPointsToday}/${state.settings.heartPointsGoal} Heart pts, ${activeDays}/7 active days this week. Latest activity: ${latest ? `${latest.title} (${latest.distanceKm} km, ${latest.avgPace})` : 'None logged'}.`;
    }
    return `Based strictly on your recorded logs: ${state.moveMinutesToday} Move mins today, ${state.workoutLogs.length} strength logs, and ${totalProtein}g verified Indian food protein. Ask about exercise form (e.g. "Bench Press form") or "Weekly summary". Not medical advice.`;
  };

  const handleAskCoach = (text: string) => {
    if (!text.trim()) return;
    const reply = generateBoundedReply(text);
    setMessages((prev) => [...prev, { role: 'user', text: text.trim() }, { role: 'ai', text: reply }]);
    setPromptInput('');
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      <div className="flex items-center gap-gutter-xs">
        {[
          { id: 'coach', label: 'AI & Reports' },
          { id: 'wearables', label: 'Wearables (F)' },
          { id: 'premium', label: 'Premium ₹199' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id as typeof subTab)}
            className={`flex-1 min-h-[38px] px-gutter-sm rounded-full text-label-sm transition-colors duration-state-change ${
              subTab === tab.id
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low border border-outline-variant text-on-surface-variant'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'coach' && (
        <>
          {/* Bounded AI Coach */}
          <article className="p-gutter-lg rounded-lg bg-surface-container-low border border-primary flex flex-col gap-gutter-md">
            <header className="flex items-start justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-md">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary-container text-on-primary-container">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    smart_toy
                  </span>
                </span>
                <div>
                  <h2 className="font-headline text-title-md text-on-surface">Bounded AI Coach</h2>
                  <span className="text-label-sm text-on-surface-variant">
                    Safety-checked guidance from logged app data
                  </span>
                </div>
              </div>
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface-container-highest text-primary text-label-sm">
                AI
              </span>
            </header>

            <div className="flex flex-wrap gap-gutter-xs">
              {['Dumbbell Bench Press form', 'Weekly summary', 'Protein log summary'].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleAskCoach(q)}
                  className="px-gutter-md py-gutter-xs rounded-full bg-surface-container border border-outline-variant text-label-sm text-primary hover:border-primary"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-gutter-sm max-h-64 overflow-y-auto p-gutter-sm rounded-md bg-surface-container border border-outline-variant">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`p-gutter-sm rounded-md text-body-md ${
                    m.role === 'ai'
                      ? 'bg-surface-container-low text-on-surface border border-outline-variant'
                      : 'bg-primary-container text-on-primary-container self-end'
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>

            <form
              className="flex gap-gutter-xs"
              onSubmit={(e) => {
                e.preventDefault();
                handleAskCoach(promptInput);
              }}
            >
              <input
                type="text"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Ask about form or your recorded logs..."
                className="flex-1 rounded-full bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm text-label-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
              />
              <button
                type="submit"
                className="px-gutter-lg rounded-full bg-primary text-on-primary text-label-sm"
              >
                Ask
              </button>
            </form>
          </article>

          {/* Progress & Weekly Reports (Opt-in Sunday Summary) */}
          <article className="p-gutter-lg rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-md">
            <header className="flex items-start justify-between gap-gutter-sm">
              <div>
                <h3 className="font-headline text-title-md text-on-surface">
                  Progress &amp; Weekly Reports
                </h3>
                <span className="text-label-sm text-on-surface-variant">Opt-in Sunday summary</span>
              </div>
              <button
                type="button"
                onClick={onToggleSundayReport}
                className={`px-gutter-md py-gutter-xs rounded-full border text-label-sm ${
                  state.settings.sundayWeeklyReportOptIn
                    ? 'bg-primary-container border-primary text-on-primary-container'
                    : 'bg-surface-container border-outline-variant text-on-surface-variant'
                }`}
              >
                {state.settings.sundayWeeklyReportOptIn ? 'Opted In' : 'Opted Out'}
              </button>
            </header>
            <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex flex-col gap-gutter-xs">
              <span className="text-label-sm text-primary">Factual Sunday Log Summary</span>
              <p className="text-body-md text-on-surface-variant">
                {activeDays} / 7 active days recorded · {state.sessions.length} cardio/GPS sessions ·{' '}
                {state.workoutLogs.length} strength logs · {totalProtein}g verified protein today.
              </p>
            </div>
          </article>
        </>
      )}

      {subTab === 'wearables' && (
        /* Category F: Wearable and Device Integration (7 Modules) */
        <section className="flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">
                Wearable &amp; Device Integration
              </h2>
              <span className="text-label-sm text-on-surface-variant">
                Fitness Data &amp; Wearable Activity Synchronisation
              </span>
            </div>
            <button
              type="button"
              onClick={onSyncAllWearables}
              className="px-gutter-md min-h-[36px] rounded-full bg-primary text-on-primary text-label-sm"
            >
              Sync Now
            </button>
          </header>

          {state.wearables.map((device) => (
            <article
              key={device.id}
              className="p-gutter-lg rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-xs">
                <span className="text-label-sm text-primary">{device.category}</span>
                <h3 className="font-headline text-title-md text-on-surface">{device.name}</h3>
                <span className="text-label-sm text-on-surface-variant">
                  {device.lastSync}
                  {device.connected && device.batteryPct ? ` · ${device.batteryPct}% battery` : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onToggleWearable(device.id)}
                className={`px-gutter-md min-h-[36px] rounded-full border text-label-sm ${
                  device.connected
                    ? 'bg-primary-container border-primary text-on-primary-container'
                    : 'bg-surface-container border-outline-variant text-on-surface'
                }`}
              >
                {device.connected ? 'Connected' : 'Connect'}
              </button>
            </article>
          ))}
        </section>
      )}

      {subTab === 'premium' && (
        /* Category G: Premium Features (6 Modules) & Simple Pricing */
        <section className="flex flex-col gap-gutter-md">
          <article className="p-gutter-lg rounded-lg bg-surface-container-low border border-secondary flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between">
              <div>
                <h2 className="font-headline text-title-md text-on-surface">G. Premium Features</h2>
                <span className="text-label-sm text-on-surface-variant">
                  ₹0 Free vs ₹199/month Premium
                </span>
              </div>
              <span className="font-mono text-mono-sm text-secondary tabular-nums">₹199/mo</span>
            </header>

            <div className="flex flex-wrap gap-gutter-xs">
              {[
                'Advanced Training Analysis',
                'Training Plans',
                'Route Recommendations',
                'Advanced Performance Metrics',
                'Detailed Training Insights',
                'Advanced Goals and Progress Tracking',
              ].map((feat) => (
                <span
                  key={feat}
                  className="px-gutter-md py-gutter-xs rounded-full bg-secondary-container border border-secondary text-label-sm text-on-secondary-container"
                >
                  {feat}
                </span>
              ))}
            </div>

            {state.settings.tier === 'premium' ? (
              <div className="p-gutter-md rounded-md bg-surface-container border border-secondary flex flex-col gap-gutter-xs">
                <span className="text-label-sm text-secondary font-semibold">
                  Premium Active — Unlocked Modules
                </span>
                <p className="text-body-md text-on-surface-variant">
                  Based strictly on your logs: {state.sessions.length} recorded sessions,{' '}
                  {state.workoutLogs.length} strength logs, and {state.routes.length} saved routes.
                </p>
              </div>
            ) : (
              <p className="text-body-md text-on-surface-variant">
                Free tier covers workout logging and Indian food search. Upgrade to Premium (₹199/month) to unlock all 6 advanced modules above.
              </p>
            )}

            <button
              type="button"
              onClick={onTogglePremium}
              className="w-full min-h-[48px] rounded-full bg-secondary text-on-secondary text-label-lg"
            >
              {state.settings.tier === 'premium'
                ? 'Switch Back to Free Tier (₹0)'
                : 'Unlock Premium — ₹199/month'}
            </button>
          </article>
        </section>
      )}
    </div>
  );
};
