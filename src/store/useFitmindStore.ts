import { useEffect, useState } from 'react';
import {
  ActivityType,
  getDailySummary,
  getWeeklyTrends,
  processRawEvent,
  resetHealthStore,
  UserHealthProfile,
} from '../features/health-monitoring';
import {
  ActivitySession,
  AppSettings,
  AthleteProfile,
  ChallengeItem,
  ClubItem,
  LoggedMeal,
  RouteItem,
  WearableDevice,
  WorkoutExerciseLog,
} from '../types';
import {
  INITIAL_ATHLETES,
  INITIAL_CHALLENGES,
  INITIAL_CLUBS,
  INITIAL_ROUTES,
  INITIAL_SESSIONS,
  INITIAL_SETTINGS,
  INITIAL_WEARABLES,
  INITIAL_WEEKLY_CONSISTENCY,
  INITIAL_WORKOUT_LOGS,
} from '../data/fitmindData';

export interface FitmindState {
  moveMinutesToday: number;
  heartPointsToday: number;
  stepsToday: number;
  caloriesBurnedToday: number;
  weeklyConsistency: { day: string; moveMin: number; active: boolean }[];
  sessions: ActivitySession[];
  workoutLogs: WorkoutExerciseLog[];
  loggedMeals: LoggedMeal[];
  routes: RouteItem[];
  challenges: ChallengeItem[];
  clubs: ClubItem[];
  athletes: AthleteProfile[];
  wearables: WearableDevice[];
  settings: AppSettings;
}

const STORAGE_KEY = 'fitmind_ai_state_v1';

const DEFAULT_MEALS: LoggedMeal[] = [];

const DEFAULT_STATE: FitmindState = {
  moveMinutesToday: 0,
  heartPointsToday: 0,
  stepsToday: 0,
  caloriesBurnedToday: 0,
  weeklyConsistency: INITIAL_WEEKLY_CONSISTENCY,
  sessions: INITIAL_SESSIONS,
  workoutLogs: INITIAL_WORKOUT_LOGS,
  loggedMeals: DEFAULT_MEALS,
  routes: INITIAL_ROUTES,
  challenges: INITIAL_CHALLENGES,
  clubs: INITIAL_CLUBS,
  athletes: INITIAL_ATHLETES,
  wearables: INITIAL_WEARABLES,
  settings: INITIAL_SETTINGS,
};

function loadInitialState(): FitmindState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<FitmindState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      settings: {
        ...INITIAL_SETTINGS,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useFitmindStore() {
  const [state, setState] = useState<FitmindState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const addQuick15Min = () => {
    setState((prev) => {
      const nextMove = prev.moveMinutesToday + 15;
      const nextHeart = prev.heartPointsToday + 10;
      const nextCals = prev.caloriesBurnedToday + 95;
      const nextSteps = prev.stepsToday + 1450;
      const updatedWeek = prev.weeklyConsistency.map((item, idx) =>
        idx === prev.weeklyConsistency.length - 1
          ? {
              ...item,
              moveMin: item.moveMin + 15,
              active: item.moveMin + 15 >= prev.settings.moveGoalMin * 0.75,
            }
          : item
      );
      return {
        ...prev,
        moveMinutesToday: nextMove,
        heartPointsToday: nextHeart,
        caloriesBurnedToday: nextCals,
        stepsToday: nextSteps,
        weeklyConsistency: updatedWeek,
      };
    });
  };

  const recordSession = (session: Omit<ActivitySession, 'id' | 'kudosCount' | 'comments'>) => {
    // Mirror session into the unified priority-deduplicated health monitoring engine
    const endMs = Date.now();
    const startMs = endMs - Math.max(1, session.durationMin) * 60_000;
    const sportMap: Record<ActivitySession['sport'], ActivityType> = {
      Run: 'running',
      Cycling: 'cycling',
      Walking: 'walking',
      Hiking: 'brisk_walking',
      Swimming: 'swimming',
      Workout: 'strength',
    };
    processRawEvent({
      domain: 'workout',
      source: 'phone_sensor',
      start_time: startMs,
      end_time: endMs,
      activity_type: sportMap[session.sport] ?? 'walking',
      gps_distance_km: session.distanceKm > 0 ? session.distanceKm : undefined,
      avg_hr_bpm: session.avgHr > 0 ? session.avgHr : undefined,
    });

    setState((prev) => {
      const newSession: ActivitySession = {
        ...session,
        id: `act-${Date.now()}`,
        kudosCount: 1,
        likedByMe: false,
        comments: [],
      };
      const nextMove = prev.moveMinutesToday + session.moveMinutes;
      const nextHeart = prev.heartPointsToday + session.heartPoints;
      const nextCals = prev.caloriesBurnedToday + session.calories;
      const nextSteps =
        prev.stepsToday +
        (session.sport === 'Run' || session.sport === 'Walking' || session.sport === 'Hiking'
          ? Math.round(session.distanceKm * 1250)
          : 400);

      const updatedChallenges = prev.challenges.map((c) => {
        if (!c.joined) return c;
        if (c.type === 'Distance') {
          return { ...c, currentValue: Number((c.currentValue + session.distanceKm).toFixed(1)) };
        }
        if (c.type === 'Monthly') {
          return { ...c, currentValue: c.currentValue + session.moveMinutes };
        }
        if (c.type === 'Elevation') {
          return { ...c, currentValue: c.currentValue + session.elevationM };
        }
        if (c.type === 'Time') {
          return { ...c, currentValue: Number((c.currentValue + session.durationMin / 60).toFixed(1)) };
        }
        return c;
      });

      const updatedWeek = prev.weeklyConsistency.map((item, idx) =>
        idx === prev.weeklyConsistency.length - 1
          ? {
              ...item,
              moveMin: item.moveMin + session.moveMinutes,
              active: item.moveMin + session.moveMinutes >= prev.settings.moveGoalMin * 0.75,
            }
          : item
      );

      return {
        ...prev,
        moveMinutesToday: nextMove,
        heartPointsToday: nextHeart,
        caloriesBurnedToday: nextCals,
        stepsToday: nextSteps,
        weeklyConsistency: updatedWeek,
        sessions: [newSession, ...prev.sessions],
        challenges: updatedChallenges,
      };
    });
  };

  const toggleKudos = (sessionId: string) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              likedByMe: !s.likedByMe,
              kudosCount: s.likedByMe ? Math.max(0, s.kudosCount - 1) : s.kudosCount + 1,
            }
          : s
      ),
    }));
  };

  const addComment = (sessionId: string, text: string) => {
    if (!text.trim()) return;
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              comments: [...s.comments, { id: `c-${Date.now()}`, author: 'You', text: text.trim() }],
            }
          : s
      ),
    }));
  };

  const toggleShareSession = (sessionId: string) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) => (s.id === sessionId ? { ...s, shared: !s.shared } : s)),
    }));
  };

  const logWorkoutExercise = (entry: Omit<WorkoutExerciseLog, 'id' | 'loggedAt'>) => {
    const endMs = Date.now();
    processRawEvent({
      domain: 'workout',
      source: 'manual',
      start_time: endMs - 10 * 60_000,
      end_time: endMs,
      activity_type: 'strength',
    });

    setState((prev) => {
      const newLog: WorkoutExerciseLog = {
        ...entry,
        id: `wk-${Date.now()}`,
        loggedAt: 'Just now',
      };
      return {
        ...prev,
        moveMinutesToday: prev.moveMinutesToday + 10,
        heartPointsToday: prev.heartPointsToday + 6,
        caloriesBurnedToday: prev.caloriesBurnedToday + 65,
        workoutLogs: [newLog, ...prev.workoutLogs],
      };
    });
  };

  const logMeal = (meal: Omit<LoggedMeal, 'id' | 'loggedAt'>) => {
    setState((prev) => ({
      ...prev,
      loggedMeals: [
        {
          ...meal,
          id: `meal-${Date.now()}`,
          loggedAt: 'Just now',
        },
        ...prev.loggedMeals,
      ],
    }));
  };

  const removeMeal = (mealId: string) => {
    setState((prev) => ({
      ...prev,
      loggedMeals: prev.loggedMeals.filter((m) => m.id !== mealId),
    }));
  };

  const toggleSaveRoute = (routeId: string) => {
    setState((prev) => ({
      ...prev,
      routes: prev.routes.map((r) => (r.id === routeId ? { ...r, saved: !r.saved } : r)),
    }));
  };

  const addCustomRoute = (route: Omit<RouteItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      routes: [{ ...route, id: `route-${Date.now()}` }, ...prev.routes],
    }));
  };

  const toggleJoinChallenge = (challengeId: string) => {
    setState((prev) => ({
      ...prev,
      challenges: prev.challenges.map((c) =>
        c.id === challengeId
          ? {
              ...c,
              joined: !c.joined,
              participants: c.joined ? c.participants - 1 : c.participants + 1,
            }
          : c
      ),
    }));
  };

  const toggleJoinClub = (clubId: string) => {
    setState((prev) => ({
      ...prev,
      clubs: prev.clubs.map((cl) =>
        cl.id === clubId
          ? {
              ...cl,
              joined: !cl.joined,
              members: cl.joined ? cl.members - 1 : cl.members + 1,
            }
          : cl
      ),
    }));
  };

  const createClub = (name: string, city: string) => {
    if (!name.trim()) return;
    setState((prev) => ({
      ...prev,
      clubs: [
        {
          id: `cl-${Date.now()}`,
          name: name.trim(),
          city: city.trim() || 'India',
          members: 1,
          weeklyKm: 0,
          joined: true,
        },
        ...prev.clubs,
      ],
    }));
  };

  const toggleFollowAthlete = (athleteId: string) => {
    setState((prev) => ({
      ...prev,
      athletes: prev.athletes.map((a) =>
        a.id === athleteId
          ? {
              ...a,
              isFollowing: !a.isFollowing,
              followers: a.isFollowing ? a.followers - 1 : a.followers + 1,
            }
          : a
      ),
    }));
  };

  const toggleWearable = (deviceId: string) => {
    setState((prev) => ({
      ...prev,
      wearables: prev.wearables.map((w) =>
        w.id === deviceId
          ? {
              ...w,
              connected: !w.connected,
              lastSync: !w.connected ? 'Synced just now' : 'Disconnected',
              batteryPct: !w.connected ? w.batteryPct ?? 88 : w.batteryPct,
            }
          : w
      ),
    }));
  };

  const syncAllWearables = () => {
    setState((prev) => ({
      ...prev,
      wearables: prev.wearables.map((w) =>
        w.connected ? { ...w, lastSync: 'Synced just now' } : w
      ),
    }));
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const resetDemoData = () => {
    resetHealthStore();
    setState(DEFAULT_STATE);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const getUnifiedDailySummary = (date?: string, profile?: UserHealthProfile) =>
    getDailySummary(date ?? new Date().toISOString().slice(0, 10), {
      goals: {
        steps: 10000,
        active_minutes: state.settings.moveGoalMin,
        cardio_points: state.settings.heartPointsGoal,
        sleep_hours: 8,
      },
      ...profile,
    });

  const getUnifiedWeeklyTrends = (endDate?: string, profile?: UserHealthProfile) =>
    getWeeklyTrends(endDate ?? new Date().toISOString().slice(0, 10), {
      goals: {
        steps: 10000,
        active_minutes: state.settings.moveGoalMin,
        cardio_points: state.settings.heartPointsGoal,
        sleep_hours: 8,
      },
      ...profile,
    });

  return {
    state,
    addQuick15Min,
    recordSession,
    toggleKudos,
    addComment,
    toggleShareSession,
    logWorkoutExercise,
    logMeal,
    removeMeal,
    toggleSaveRoute,
    addCustomRoute,
    toggleJoinChallenge,
    toggleJoinClub,
    createClub,
    toggleFollowAthlete,
    toggleWearable,
    syncAllWearables,
    updateSettings,
    resetDemoData,
    processHealthEvent: processRawEvent,
    getUnifiedDailySummary,
    getUnifiedWeeklyTrends,
  };
}
