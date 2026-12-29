import React, { useMemo, useState } from 'react';
import { FitmindState } from '../store/useFitmindStore';
import {
  ActivitySession,
  LoggedMeal,
  RouteItem,
  WorkoutExerciseLog,
} from '../types';
import { AiAndDevicesView } from './AiAndDevicesView';
import { AuthUser } from './LoginRegisterView';
import { NutritionView } from './NutritionView';
import { SocialView } from './SocialView';
import { TrackerView } from './TrackerView';
import { WorkoutsView } from './WorkoutsView';

export type WorkingModuleTarget =
  | { view: 'tracker'; subView?: 'record' | 'routes'; title: string }
  | { view: 'workouts'; subView?: 'tracker' | 'analytics'; title: string }
  | { view: 'nutrition'; title: string }
  | { view: 'social'; subView?: 'feed' | 'challenges'; title: string }
  | { view: 'ai'; subView?: 'coach' | 'wearables' | 'premium'; title: string };

interface BrowseViewProps {
  state: FitmindState;
  authUser: AuthUser;
  onOpenSettings: () => void;
  onQuickAdd15: () => void;
  onRecordSession: (session: Omit<ActivitySession, 'id' | 'kudosCount' | 'comments'>) => void;
  onToggleSaveRoute: (routeId: string) => void;
  onAddCustomRoute: (route: Omit<RouteItem, 'id'>) => void;
  onLogWorkoutExercise: (entry: Omit<WorkoutExerciseLog, 'id' | 'loggedAt'>) => void;
  onLogMeal: (meal: Omit<LoggedMeal, 'id' | 'loggedAt'>) => void;
  onRemoveMeal: (mealId: string) => void;
  onToggleKudos: (id: string) => void;
  onAddComment: (id: string, text: string) => void;
  onToggleShare: (id: string) => void;
  onToggleJoinChallenge: (id: string) => void;
  onToggleJoinClub: (id: string) => void;
  onCreateClub: (name: string, city: string) => void;
  onToggleFollowAthlete: (id: string) => void;
  onToggleWearable: (deviceId: string) => void;
  onSyncAllWearables: () => void;
  onTogglePremium: () => void;
  onToggleSundayReport: () => void;
}

interface BrowseItem {
  name: string;
  icon: string;
  target: WorkingModuleTarget;
}

interface BrowseCategory {
  id: string;
  title: string;
  icon: string;
  accent: 'primary' | 'secondary';
  items: BrowseItem[];
}

const CATEGORIES: BrowseCategory[] = [
  {
    id: 'activity',
    title: 'Activity Tracking',
    icon: 'directions_run',
    accent: 'primary',
    items: [
      { name: 'Run', icon: 'directions_run', target: { view: 'tracker', subView: 'record', title: 'Run Tracker' } },
      { name: 'Cycling', icon: 'directions_bike', target: { view: 'tracker', subView: 'record', title: 'Cycling Tracker' } },
      { name: 'Walking', icon: 'directions_walk', target: { view: 'tracker', subView: 'record', title: 'Walking Tracker' } },
      { name: 'Hiking', icon: 'hiking', target: { view: 'tracker', subView: 'record', title: 'Hiking Tracker' } },
      { name: 'Swimming', icon: 'pool', target: { view: 'tracker', subView: 'record', title: 'Swimming Tracker' } },
      { name: 'Workouts', icon: 'fitness_center', target: { view: 'workouts', subView: 'tracker', title: 'Workout Tracker' } },
      { name: 'GPS', icon: 'my_location', target: { view: 'tracker', subView: 'record', title: 'GPS Tracking' } },
      { name: 'Routes', icon: 'route', target: { view: 'tracker', subView: 'routes', title: 'Maps & Routes' } },
      { name: 'Distance', icon: 'straighten', target: { view: 'tracker', subView: 'record', title: 'Distance Tracking' } },
      { name: 'Speed', icon: 'speed', target: { view: 'tracker', subView: 'record', title: 'Speed Tracking' } },
      { name: 'Pace', icon: 'timer', target: { view: 'tracker', subView: 'record', title: 'Pace Tracking' } },
      { name: 'Elevation', icon: 'terrain', target: { view: 'tracker', subView: 'routes', title: 'Elevation & Routes' } },
      { name: 'Calories', icon: 'local_fire_department', target: { view: 'tracker', subView: 'record', title: 'Calories Burned' } },
      { name: 'Heart Rate', icon: 'favorite', target: { view: 'tracker', subView: 'record', title: 'Heart Rate Tracking' } },
      { name: 'Duration', icon: 'schedule', target: { view: 'tracker', subView: 'record', title: 'Activity Duration' } },
      { name: 'Auto-Pause', icon: 'pause_circle', target: { view: 'tracker', subView: 'record', title: 'Auto-Pause Settings' } },
      { name: 'Live Track', icon: 'sensors', target: { view: 'tracker', subView: 'record', title: 'Live Activity Recording' } },
    ],
  },
  {
    id: 'analytics',
    title: 'Performance Analytics',
    icon: 'monitoring',
    accent: 'secondary',
    items: [
      { name: 'Training Log', icon: 'calendar_month', target: { view: 'workouts', subView: 'tracker', title: 'Training Log' } },
      { name: 'History', icon: 'history', target: { view: 'workouts', subView: 'analytics', title: 'Activity History' } },
      { name: 'Personal PRs', icon: 'military_tech', target: { view: 'workouts', subView: 'analytics', title: 'Personal Records' } },
      { name: 'Segments', icon: 'flag', target: { view: 'workouts', subView: 'analytics', title: 'Segment Performance' } },
      { name: 'Effort', icon: 'bolt', target: { view: 'workouts', subView: 'analytics', title: 'Relative Effort' } },
      { name: 'Load', icon: 'trending_up', target: { view: 'workouts', subView: 'analytics', title: 'Training Load' } },
      { name: 'Freshness', icon: 'battery_charging_full', target: { view: 'workouts', subView: 'analytics', title: 'Fitness & Freshness' } },
      { name: 'Pace Split', icon: 'av_timer', target: { view: 'workouts', subView: 'analytics', title: 'Pace Analysis' } },
      { name: 'Speed Graph', icon: 'show_chart', target: { view: 'workouts', subView: 'analytics', title: 'Speed Analysis' } },
      { name: 'Elevation', icon: 'area_chart', target: { view: 'workouts', subView: 'analytics', title: 'Elevation Analysis' } },
      { name: 'HR Zones', icon: 'monitor_heart', target: { view: 'workouts', subView: 'analytics', title: 'Heart Rate Zones' } },
      { name: 'Trends', icon: 'insights', target: { view: 'workouts', subView: 'analytics', title: 'Performance Trends' } },
      { name: 'Weekly Stats', icon: 'date_range', target: { view: 'workouts', subView: 'analytics', title: 'Weekly Statistics' } },
      { name: 'Monthly Stats', icon: 'calendar_today', target: { view: 'workouts', subView: 'analytics', title: 'Monthly Statistics' } },
      { name: 'Yearly Stats', icon: 'event_note', target: { view: 'workouts', subView: 'analytics', title: 'Yearly Statistics' } },
    ],
  },
  {
    id: 'nutrition',
    title: 'Nutrition & Indian Food',
    icon: 'restaurant',
    accent: 'primary',
    items: [
      { name: 'Indian Foods', icon: 'lunch_dining', target: { view: 'nutrition', title: 'Verified Indian Foods' } },
      { name: 'Protein Plan', icon: 'egg_alt', target: { view: 'nutrition', title: 'Daily Protein Plan' } },
      { name: 'Macro Totals', icon: 'pie_chart', target: { view: 'nutrition', title: 'Calories & Macros' } },
    ],
  },
  {
    id: 'social',
    title: 'Social Features',
    icon: 'groups',
    accent: 'secondary',
    items: [
      { name: 'Profiles', icon: 'account_circle', target: { view: 'social', subView: 'feed', title: 'Athlete Profiles' } },
      { name: 'Feed', icon: 'dynamic_feed', target: { view: 'social', subView: 'feed', title: 'Activity Feed' } },
      { name: 'Followers', icon: 'person_add', target: { view: 'social', subView: 'feed', title: 'Followers' } },
      { name: 'Following', icon: 'how_to_reg', target: { view: 'social', subView: 'feed', title: 'Following' } },
      { name: 'Kudos', icon: 'thumb_up', target: { view: 'social', subView: 'feed', title: 'Kudos' } },
      { name: 'Comments', icon: 'chat_bubble', target: { view: 'social', subView: 'feed', title: 'Comments' } },
      { name: 'Share', icon: 'share', target: { view: 'social', subView: 'feed', title: 'Activity Sharing' } },
      { name: 'Create Club', icon: 'add_circle', target: { view: 'social', subView: 'feed', title: 'Club Creation' } },
      { name: 'Join Clubs', icon: 'groups', target: { view: 'social', subView: 'feed', title: 'Club Membership' } },
      { name: 'Group Goals', icon: 'flag_circle', target: { view: 'social', subView: 'challenges', title: 'Group Challenges' } },
      { name: 'Community', icon: 'forum', target: { view: 'social', subView: 'feed', title: 'Community' } },
      { name: 'Discover', icon: 'explore', target: { view: 'social', subView: 'feed', title: 'Discover Athletes' } },
    ],
  },
  {
    id: 'challenges',
    title: 'Challenges & Competition',
    icon: 'emoji_events',
    accent: 'primary',
    items: [
      { name: 'Monthly', icon: 'calendar_month', target: { view: 'social', subView: 'challenges', title: 'Monthly Challenges' } },
      { name: 'Distance', icon: 'route', target: { view: 'social', subView: 'challenges', title: 'Distance Challenges' } },
      { name: 'Time', icon: 'timer', target: { view: 'social', subView: 'challenges', title: 'Time Challenges' } },
      { name: 'Elevation', icon: 'landscape', target: { view: 'social', subView: 'challenges', title: 'Elevation Challenges' } },
      { name: 'My Goals', icon: 'target', target: { view: 'social', subView: 'challenges', title: 'Personal Goals' } },
      { name: 'Leaderboards', icon: 'leaderboard', target: { view: 'social', subView: 'challenges', title: 'Leaderboards' } },
      { name: 'Segments', icon: 'emoji_flags', target: { view: 'social', subView: 'challenges', title: 'Segment Leaderboards' } },
      { name: 'Achievements', icon: 'workspace_premium', target: { view: 'social', subView: 'challenges', title: 'Virtual Achievements' } },
      { name: 'Badges', icon: 'verified', target: { view: 'social', subView: 'challenges', title: 'Challenge Badges' } },
    ],
  },
  {
    id: 'guidance',
    title: 'Guidance',
    icon: 'school',
    accent: 'primary',
    items: [
      { name: 'Academy', icon: 'school', target: { view: 'ai', subView: 'coach', title: 'FITMIND Academy & AI' } },
      { name: 'Workouts', icon: 'fitness_center', target: { view: 'workouts', subView: 'tracker', title: 'Workout Splits' } },
      { name: 'Nutrition', icon: 'nutrition', target: { view: 'nutrition', title: 'Indian Nutrition Guide' } },
      { name: 'Anatomy', icon: 'accessibility_new', target: { view: 'ai', subView: 'coach', title: 'Muscle & Form Guide' } },
      { name: 'Bodybuilding', icon: 'sports_gymnastics', target: { view: 'workouts', subView: 'tracker', title: 'Strength Splits' } },
      { name: 'Exercises', icon: 'directions_run', target: { view: 'workouts', subView: 'tracker', title: 'Exercise Logger' } },
      { name: 'Diet & Meals', icon: 'restaurant_menu', target: { view: 'nutrition', title: 'Diet & Meal Logger' } },
      { name: 'Supplements', icon: 'medication', target: { view: 'ai', subView: 'coach', title: 'Bounded AI Coach' } },
      { name: 'Recovery', icon: 'bedtime', target: { view: 'ai', subView: 'coach', title: 'Recovery Guidance' } },
      { name: 'Science Hub', icon: 'science', target: { view: 'ai', subView: 'coach', title: 'Science & Form Cues' } },
      { name: 'Myth Buster', icon: 'fact_check', target: { view: 'ai', subView: 'coach', title: 'AI Coach Q&A' } },
      { name: 'Quiz Arena', icon: 'quiz', target: { view: 'ai', subView: 'coach', title: 'Quiz & Guidance' } },
      { name: 'Daily Muscle', icon: 'bolt', target: { view: 'workouts', subView: 'tracker', title: 'Daily Workout' } },
      { name: 'Daily Tips', icon: 'lightbulb', target: { view: 'ai', subView: 'coach', title: 'Daily Coaching Tips' } },
      { name: 'AI Tutor', icon: 'smart_toy', target: { view: 'ai', subView: 'coach', title: 'Bounded AI Coach' } },
      { name: 'Wearables', icon: 'watch', target: { view: 'ai', subView: 'wearables', title: 'Wearable & Device Sync' } },
      { name: 'Premium', icon: 'workspace_premium', target: { view: 'ai', subView: 'premium', title: 'Premium Plans & Metrics' } },
      { name: 'Challenges', icon: 'emoji_events', target: { view: 'social', subView: 'challenges', title: 'Challenges' } },
      { name: 'Progress', icon: 'trending_up', target: { view: 'workouts', subView: 'analytics', title: 'Progress Analytics' } },
      { name: 'Research', icon: 'library_books', target: { view: 'ai', subView: 'coach', title: 'Weekly Reports & AI' } },
    ],
  },
];

export const BrowseView: React.FC<BrowseViewProps> = ({
  state,
  authUser,
  onOpenSettings,
  onQuickAdd15,
  onRecordSession,
  onToggleSaveRoute,
  onAddCustomRoute,
  onLogWorkoutExercise,
  onLogMeal,
  onRemoveMeal,
  onToggleKudos,
  onAddComment,
  onToggleShare,
  onToggleJoinChallenge,
  onToggleJoinClub,
  onCreateClub,
  onToggleFollowAthlete,
  onToggleWearable,
  onSyncAllWearables,
  onTogglePremium,
  onToggleSundayReport,
}) => {
  const [query, setQuery] = useState('');
  const [openGroup, setOpenGroup] = useState<string | null>('activity');
  const [activeModule, setActiveModule] = useState<WorkingModuleTarget | null>(null);

  const effort = state.sessions.reduce((sum, s) => sum + s.relativeEffort, 0);
  const prs = state.sessions.filter((s) => s.isPR).length;
  const kudos = state.sessions.reduce((sum, s) => sum + s.kudosCount, 0);

  const initials = (authUser.name || 'F')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const matchingItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const results: (BrowseItem & { accent: 'primary' | 'secondary' })[] = [];
    for (const cat of CATEGORIES) {
      for (const item of cat.items) {
        if (item.name.toLowerCase().includes(q) || cat.title.toLowerCase().includes(q)) {
          results.push({ ...item, accent: cat.accent });
        }
      }
    }
    return results;
  }, [query]);

  // Working sub-module screen opened directly from any Browse tile
  if (activeModule) {
    return (
      <div className="flex flex-col gap-gutter-lg">
        <header className="flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={() => setActiveModule(null)}
            className="inline-flex items-center gap-gutter-xs px-gutter-md min-h-[42px] rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-label-sm hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span>Browse</span>
          </button>
          <h1 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
            {activeModule.title}
          </h1>
          <button
            type="button"
            aria-label="Open settings"
            onClick={onOpenSettings}
            className="shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              settings
            </span>
          </button>
        </header>

        {activeModule.view === 'tracker' && (
          <TrackerView
            state={state}
            initialSubView={activeModule.subView}
            onQuickAdd15={onQuickAdd15}
            onRecordSession={onRecordSession}
            onToggleSaveRoute={onToggleSaveRoute}
            onAddCustomRoute={onAddCustomRoute}
          />
        )}

        {activeModule.view === 'workouts' && (
          <WorkoutsView
            state={state}
            initialSubView={activeModule.subView}
            onLogWorkoutExercise={onLogWorkoutExercise}
          />
        )}

        {activeModule.view === 'nutrition' && (
          <NutritionView
            state={state}
            onLogMeal={onLogMeal}
            onRemoveMeal={onRemoveMeal}
          />
        )}

        {activeModule.view === 'social' && (
          <SocialView
            state={state}
            initialSubView={activeModule.subView}
            onToggleKudos={onToggleKudos}
            onAddComment={onAddComment}
            onToggleShare={onToggleShare}
            onToggleJoinChallenge={onToggleJoinChallenge}
            onToggleJoinClub={onToggleJoinClub}
            onCreateClub={onCreateClub}
            onToggleFollowAthlete={onToggleFollowAthlete}
          />
        )}

        {activeModule.view === 'ai' && (
          <AiAndDevicesView
            state={state}
            initialSubView={activeModule.subView}
            onToggleWearable={onToggleWearable}
            onSyncAllWearables={onSyncAllWearables}
            onTogglePremium={onTogglePremium}
            onToggleSundayReport={onToggleSundayReport}
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Top Search Bar (Google Fit Browse style) with Top-Left Settings + Avatar */}
      <header className="flex items-center gap-gutter-sm">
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

        <label className="flex-1 flex items-center gap-gutter-sm min-h-[48px] pl-gutter-md pr-gutter-xs rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant focus-within:border-light-primary dark:focus-within:border-dark-primary transition-colors duration-state-change">
          <span className="material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-md shrink-0" aria-hidden="true">
            search
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search features & data"
            aria-label="Search features and health data"
            className="w-full bg-transparent border-0 p-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:ring-0 focus:outline-none"
          />
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-headline text-label-sm border border-light-primary dark:border-dark-primary shrink-0">
            {initials}
          </span>
        </label>
      </header>

      {/* Strava Quick Highlights Strip */}
      <div className="fade-up grid grid-cols-3 gap-gutter-sm">
        <button
          type="button"
          onClick={() => setActiveModule({ view: 'workouts', subView: 'analytics', title: 'Relative Effort' })}
          className="fit-card text-left px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs border-t-2 border-t-light-secondary dark:border-t-dark-secondary hover:border-light-secondary dark:hover:border-dark-secondary active:scale-[0.98]"
        >
          <span className="inline-flex items-center gap-1 text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="material-symbols-outlined text-[14px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">bolt</span>
            Effort
          </span>
          <span className="font-headline text-headline-md tabular-nums text-light-secondary dark:text-dark-secondary">
            {effort}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveModule({ view: 'workouts', subView: 'analytics', title: 'Personal Records' })}
          className="fit-card text-left px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs border-t-2 border-t-light-primary dark:border-t-dark-primary hover:border-light-primary dark:hover:border-dark-primary active:scale-[0.98]"
        >
          <span className="inline-flex items-center gap-1 text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="material-symbols-outlined text-[14px] text-light-primary dark:text-dark-primary" aria-hidden="true">military_tech</span>
            PRs
          </span>
          <span className="font-headline text-headline-md tabular-nums text-light-primary dark:text-dark-primary">
            {prs}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveModule({ view: 'social', subView: 'feed', title: 'Kudos & Feed' })}
          className="fit-card text-left px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs border-t-2 border-t-fit-blue hover:border-light-primary dark:hover:border-dark-primary active:scale-[0.98]"
        >
          <span className="inline-flex items-center gap-1 text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="material-symbols-outlined text-[14px] text-fit-blue" aria-hidden="true">thumb_up</span>
            Kudos
          </span>
          <span className="font-headline text-headline-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {kudos}
          </span>
        </button>
      </div>

      {/* Live Search Results */}
      {query.trim() && (
        <section className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
          <span className="text-label-sm text-light-primary dark:text-dark-primary">
            Matching features ({matchingItems.length})
          </span>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-gutter-xs">
            {matchingItems.map((item) => (
              <button
                key={`${item.name}-${item.target.title}`}
                type="button"
                onClick={() => setActiveModule(item.target)}
                className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change text-left"
              >
                <span
                  className={`material-symbols-outlined text-title-md shrink-0 ${
                    item.accent === 'secondary'
                      ? 'text-light-secondary dark:text-dark-secondary'
                      : 'text-light-primary dark:text-dark-primary'
                  }`}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span className="text-label-sm text-light-on-surface dark:text-dark-on-surface truncate">
                  {item.name}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Browse Categories Accordion List (All 6 Categories Visible & Interactive) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
        {CATEGORIES.map((cat) => {
          const isOpen = openGroup === cat.id;
          return (
            <section
              key={cat.id}
              className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant transition-colors duration-state-change"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenGroup(isOpen ? null : cat.id)}
                className="w-full flex items-center justify-between gap-gutter-md p-gutter-md active:scale-[0.99] transition-transform duration-state-change text-left"
              >
                <div className="flex items-center gap-gutter-md">
                  <span
                    className={`inline-flex items-center justify-center w-11 h-11 rounded-full shrink-0 ${
                      cat.accent === 'secondary'
                        ? 'bg-light-secondary-container/25 dark:bg-dark-secondary-container/25 text-light-secondary dark:text-dark-secondary'
                        : 'bg-light-primary-container/25 dark:bg-dark-primary-container/25 text-light-primary dark:text-dark-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {cat.icon}
                    </span>
                  </span>
                  <div className="flex flex-col">
                    <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {cat.title}
                    </span>
                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {cat.items.length} live features · Tap to open
                    </span>
                  </div>
                </div>
                <span
                  className={`material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant transition-transform duration-state-change shrink-0 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </button>

              {isOpen && (
                <div className="px-gutter-md pb-gutter-md grid grid-cols-2 gap-gutter-xs">
                  {cat.items.map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => setActiveModule(item.target)}
                      className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary active:scale-[0.98] transition-all duration-state-change text-left"
                    >
                      <span
                        className={`material-symbols-outlined text-title-md shrink-0 ${
                          cat.accent === 'secondary'
                            ? 'text-light-secondary dark:text-dark-secondary'
                            : 'text-light-primary dark:text-dark-primary'
                        }`}
                        aria-hidden="true"
                      >
                        {item.icon}
                      </span>
                      <span className="text-label-sm text-light-on-surface dark:text-dark-on-surface truncate">
                        {item.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
