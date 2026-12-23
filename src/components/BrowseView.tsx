import React, { useMemo, useState } from 'react';
import { FitmindState } from '../store/useFitmindStore';
import { AuthUser } from './LoginRegisterView';

interface BrowseViewProps {
  state: FitmindState;
  authUser: AuthUser;
  onOpenSettings: () => void;
}

interface BrowseCategory {
  id: string;
  title: string;
  icon: string;
  accent: 'primary' | 'secondary';
  items: { name: string; icon: string }[];
}

const CATEGORIES: BrowseCategory[] = [
  {
    id: 'activity',
    title: 'Activity Tracking',
    icon: 'directions_run',
    accent: 'primary',
    items: [
      { name: 'Run', icon: 'directions_run' },
      { name: 'Cycling', icon: 'directions_bike' },
      { name: 'Walking', icon: 'directions_walk' },
      { name: 'Hiking', icon: 'hiking' },
      { name: 'Swimming', icon: 'pool' },
      { name: 'Workouts', icon: 'fitness_center' },
      { name: 'GPS', icon: 'my_location' },
      { name: 'Routes', icon: 'route' },
      { name: 'Distance', icon: 'straighten' },
      { name: 'Speed', icon: 'speed' },
      { name: 'Pace', icon: 'timer' },
      { name: 'Elevation', icon: 'terrain' },
      { name: 'Calories', icon: 'local_fire_department' },
      { name: 'Heart Rate', icon: 'favorite' },
      { name: 'Duration', icon: 'schedule' },
      { name: 'Auto-Pause', icon: 'pause_circle' },
      { name: 'Live Track', icon: 'sensors' },
    ],
  },
  {
    id: 'analytics',
    title: 'Performance Analytics',
    icon: 'monitoring',
    accent: 'secondary',
    items: [
      { name: 'Training Log', icon: 'calendar_month' },
      { name: 'History', icon: 'history' },
      { name: 'Personal PRs', icon: 'military_tech' },
      { name: 'Segments', icon: 'flag' },
      { name: 'Effort', icon: 'bolt' },
      { name: 'Load', icon: 'trending_up' },
      { name: 'Freshness', icon: 'battery_charging_full' },
      { name: 'Pace Split', icon: 'av_timer' },
      { name: 'Speed Graph', icon: 'show_chart' },
      { name: 'Elevation', icon: 'area_chart' },
      { name: 'HR Zones', icon: 'monitor_heart' },
      { name: 'Trends', icon: 'insights' },
      { name: 'Weekly Stats', icon: 'date_range' },
      { name: 'Monthly Stats', icon: 'calendar_today' },
      { name: 'Yearly Stats', icon: 'event_note' },
    ],
  },
  {
    id: 'nutrition',
    title: 'Nutrition & Indian Food',
    icon: 'restaurant',
    accent: 'primary',
    items: [
      { name: 'Indian Foods', icon: 'lunch_dining' },
      { name: 'Protein Plan', icon: 'egg_alt' },
      { name: 'Macro Totals', icon: 'pie_chart' },
    ],
  },
  {
    id: 'social',
    title: 'Social Features',
    icon: 'groups',
    accent: 'secondary',
    items: [
      { name: 'Profiles', icon: 'account_circle' },
      { name: 'Feed', icon: 'dynamic_feed' },
      { name: 'Followers', icon: 'person_add' },
      { name: 'Following', icon: 'how_to_reg' },
      { name: 'Kudos', icon: 'thumb_up' },
      { name: 'Comments', icon: 'chat_bubble' },
      { name: 'Share', icon: 'share' },
      { name: 'Create Club', icon: 'add_circle' },
      { name: 'Join Clubs', icon: 'groups' },
      { name: 'Group Goals', icon: 'flag_circle' },
      { name: 'Community', icon: 'forum' },
      { name: 'Discover', icon: 'explore' },
    ],
  },
  {
    id: 'challenges',
    title: 'Challenges & Competition',
    icon: 'emoji_events',
    accent: 'primary',
    items: [
      { name: 'Monthly', icon: 'calendar_month' },
      { name: 'Distance', icon: 'route' },
      { name: 'Time', icon: 'timer' },
      { name: 'Elevation', icon: 'landscape' },
      { name: 'My Goals', icon: 'target' },
      { name: 'Leaderboards', icon: 'leaderboard' },
      { name: 'Segments', icon: 'emoji_flags' },
      { name: 'Achievements', icon: 'workspace_premium' },
      { name: 'Badges', icon: 'verified' },
    ],
  },
  {
    id: 'guidance',
    title: 'Guidance',
    icon: 'school',
    accent: 'primary',
    items: [
      { name: 'Academy', icon: 'school' },
      { name: 'Workouts', icon: 'fitness_center' },
      { name: 'Nutrition', icon: 'nutrition' },
      { name: 'Anatomy', icon: 'accessibility_new' },
      { name: 'Bodybuilding', icon: 'sports_gymnastics' },
      { name: 'Exercises', icon: 'directions_run' },
      { name: 'Diet & Meals', icon: 'restaurant_menu' },
      { name: 'Supplements', icon: 'medication' },
      { name: 'Recovery', icon: 'bedtime' },
      { name: 'Science Hub', icon: 'science' },
      { name: 'Myth Buster', icon: 'fact_check' },
      { name: 'Quiz Arena', icon: 'quiz' },
      { name: 'Daily Muscle', icon: 'bolt' },
      { name: 'Daily Tips', icon: 'lightbulb' },
      { name: 'AI Tutor', icon: 'smart_toy' },
      { name: 'Glossary', icon: 'menu_book' },
      { name: 'Injury Care', icon: 'healing' },
      { name: 'Challenges', icon: 'emoji_events' },
      { name: 'Progress', icon: 'trending_up' },
      { name: 'Research', icon: 'library_books' },
    ],
  },
];

export const BrowseView: React.FC<BrowseViewProps> = ({
  state,
  authUser,
  onOpenSettings,
}) => {
  const [query, setQuery] = useState('');
  const [openGroup, setOpenGroup] = useState<string | null>('activity');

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
    const results: { name: string; icon: string; accent: 'primary' | 'secondary' }[] = [];
    for (const cat of CATEGORIES) {
      for (const item of cat.items) {
        if (item.name.toLowerCase().includes(q) || cat.title.toLowerCase().includes(q)) {
          results.push({ ...item, accent: cat.accent });
        }
      }
    }
    return results;
  }, [query]);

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
      <div className="grid grid-cols-3 gap-gutter-sm">
        <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Effort
          </span>
          <span className="font-headline text-title-md tabular-nums text-light-secondary dark:text-dark-secondary">
            {effort}
          </span>
        </div>
        <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            PRs
          </span>
          <span className="font-headline text-title-md tabular-nums text-light-primary dark:text-dark-primary">
            {prs}
          </span>
        </div>
        <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Kudos
          </span>
          <span className="font-headline text-title-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {kudos}
          </span>
        </div>
      </div>

      {/* Live Search Results */}
      {query.trim() && (
        <section className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
          <span className="text-label-sm text-light-primary dark:text-dark-primary">
            Matching features ({matchingItems.length})
          </span>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-gutter-xs">
            {matchingItems.map((item) => (
              <div
                key={item.name}
                className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
              >
                <span
                  className={`material-symbols-outlined text-title-md ${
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
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Browse Categories Accordion List */}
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
                      {cat.items.length} features · Tap to view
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
                    <div
                      key={item.name}
                      className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
                    >
                      <span
                        className={`material-symbols-outlined text-title-md ${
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
                    </div>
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
