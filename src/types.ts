export type ActivitySport =
  | 'Run'
  | 'Cycling'
  | 'Walking'
  | 'Hiking'
  | 'Swimming'
  | 'Workout';

export type NavTab =
  | 'explore'
  | 'tracker'
  | 'workouts'
  | 'nutrition'
  | 'social'
  | 'ai';

export type ExploreCategoryFilter =
  | 'all'
  | 'tracker'
  | 'workouts'
  | 'nutrition'
  | 'ai';

export interface HeartRateZones {
  z1: number;
  z2: number;
  z3: number;
  z4: number;
  z5: number;
}

export interface ActivitySession {
  id: string;
  title: string;
  sport: ActivitySport;
  timeLabel: string;
  location: string;
  distanceKm: number;
  durationMin: number;
  avgPace: string;
  avgSpeedKmh: number;
  elevationM: number;
  avgHr: number;
  calories: number;
  moveMinutes: number;
  heartPoints: number;
  relativeEffort: number;
  isPR?: boolean;
  segmentName?: string;
  routeId?: string;
  hrZones: HeartRateZones;
  kudosCount: number;
  likedByMe?: boolean;
  comments: { id: string; author: string; text: string }[];
  shared?: boolean;
}

export interface WorkoutExerciseLog {
  id: string;
  split: 'Beginner' | 'Intermediate';
  name: string;
  sets: number;
  reps: number;
  loadKg: number;
  effort: 'Easy' | 'Moderate' | 'Hard' | 'PR Effort';
  loggedAt: string;
  formCue: string;
}

export interface IndianFoodItem {
  id: string;
  name: string;
  serving: string;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  calories: number;
  category: 'Vegetarian' | 'Eggetarian' | 'Non-Veg' | 'Staple';
  verified: true;
}

export interface LoggedMeal {
  id: string;
  foodId: string;
  name: string;
  serving: string;
  servingsCount: number;
  proteinG: number;
  calories: number;
  loggedAt: string;
}

export interface RouteItem {
  id: string;
  name: string;
  city: string;
  sport: ActivitySport;
  distanceKm: number;
  elevationM: number;
  popular: boolean;
  recommended: boolean;
  saved: boolean;
  segment: string;
  points: [number, number][];
}

export interface ChallengeItem {
  id: string;
  title: string;
  type: 'Monthly' | 'Distance' | 'Time' | 'Elevation' | 'Group';
  targetValue: number;
  currentValue: number;
  unit: string;
  participants: number;
  joined: boolean;
  badgeName: string;
}

export interface ClubItem {
  id: string;
  name: string;
  city: string;
  members: number;
  weeklyKm: number;
  joined: boolean;
}

export interface AthleteProfile {
  id: string;
  name: string;
  handle: string;
  city: string;
  focus: string;
  followers: number;
  following: number;
  isFollowing: boolean;
  weeklyKm: number;
}

export interface WearableDevice {
  id: string;
  name: string;
  category:
    | 'Smartwatch Integration'
    | 'GPS Watch Integration'
    | 'Heart Rate Monitor Integration'
    | 'Apple Health Integration'
    | 'Garmin Integration';
  connected: boolean;
  lastSync: string;
  batteryPct?: number;
}

export interface PlatformModule {
  name: string;
  categoryCode: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
  targetTab: NavTab;
  subView?: string;
}

export interface AppSettings {
  moveGoalMin: number;
  heartPointsGoal: number;
  dailyProteinGoalG: number;
  autoPause: boolean;
  sundayWeeklyReportOptIn: boolean;
  tier: 'free' | 'premium';
  adultIndiaConfirmed: boolean;
}
