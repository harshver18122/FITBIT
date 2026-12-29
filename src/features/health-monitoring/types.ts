export type DataSource = 'wearable' | 'phone_sensor' | 'manual';

export const SOURCE_PRIORITY: Record<DataSource, number> = {
  wearable: 3,
  phone_sensor: 2,
  manual: 1,
};

export type ActivityType =
  | 'walking'
  | 'brisk_walking'
  | 'running'
  | 'cycling'
  | 'strength'
  | 'yoga'
  | 'swimming'
  | 'hiit'
  | 'idle';

export type BiologicalSex = 'male' | 'female' | 'other';

export interface UserHealthProfile {
  weight_kg?: number;
  height_cm?: number;
  sex?: BiologicalSex;
  age_years?: number;
  stride_length_m?: number;
  max_hr_bpm?: number;
  goals?: {
    steps?: number;
    active_minutes?: number;
    cardio_points?: number;
    sleep_hours?: number;
  };
}

export interface NormalizedSegmentBase {
  id: string;
  start_time: string; // ISO-8601
  end_time: string; // ISO-8601
  source: DataSource;
  source_priority: number;
}

export interface PassiveMovementSegment extends NormalizedSegmentBase {
  domain: 'passive_movement';
  steps: number;
  gps_distance_km?: number;
}

export interface WorkoutSegment extends NormalizedSegmentBase {
  domain: 'workout';
  activity_type: ActivityType;
  gps_distance_km?: number;
  avg_pace_min_per_km?: number;
  cadence_spm?: number;
  avg_hr_bpm?: number;
}

export interface SleepStagesMinutes {
  light: number;
  deep: number;
  rem: number;
  awake: number;
}

export interface SleepSegment extends NormalizedSegmentBase {
  domain: 'sleep';
  stages?: Partial<SleepStagesMinutes>;
}

export interface VitalsEvent extends NormalizedSegmentBase {
  domain: 'vitals';
  heart_rate_bpm?: number;
  is_resting_hr?: boolean;
  weight_kg?: number;
  spo2_pct?: number;
  blood_pressure?: {
    systolic: number;
    diastolic: number;
  };
}

export type NormalizedHealthEvent =
  | PassiveMovementSegment
  | WorkoutSegment
  | SleepSegment
  | VitalsEvent;

export type RawHealthEvent =
  | {
      domain: 'passive_movement';
      id?: string;
      start_time: string | number;
      end_time: string | number;
      source: DataSource;
      steps: number;
      gps_distance_km?: number;
    }
  | {
      domain: 'workout';
      id?: string;
      start_time: string | number;
      end_time: string | number;
      source: DataSource;
      activity_type: ActivityType;
      gps_distance_km?: number;
      avg_pace_min_per_km?: number;
      cadence_spm?: number;
      avg_hr_bpm?: number;
    }
  | {
      domain: 'sleep';
      id?: string;
      start_time: string | number;
      end_time: string | number;
      source: DataSource;
      stages?: Partial<SleepStagesMinutes>;
    }
  | {
      domain: 'vitals';
      id?: string;
      start_time: string | number;
      end_time?: string | number;
      source: DataSource;
      heart_rate_bpm?: number;
      is_resting_hr?: boolean;
      weight_kg?: number;
      spo2_pct?: number;
      blood_pressure?: {
        systolic: number;
        diastolic: number;
      };
    };

export interface DailyHealthSummary {
  date: string; // YYYY-MM-DD (UTC date key for deterministic rollovers)
  steps: number;
  distance_km: number;
  active_minutes: number;
  cardio_points: number;
  basal_calories: number;
  active_calories: number;
  total_calories: number;
  sleep_hours: number;
  sleep_efficiency: number | null;
  sleep_stages: SleepStagesMinutes | null;
  resting_hr: number | null;
  hr_min: number | null;
  hr_max: number | null;
  hr_avg: number | null;
  weight_kg: number | null;
  bmi: number | null;
  spo2_pct: number | null;
  blood_pressure: { systolic: number; diastolic: number } | null;
}

export interface WeeklyHealthTrends {
  end_date: string;
  dates: string[];
  daily_summaries: DailyHealthSummary[];
  averages: {
    steps: number;
    distance_km: number;
    active_minutes: number;
    cardio_points: number;
    total_calories: number;
    sleep_hours: number;
    resting_hr: number | null;
  };
  goal_completion_pct: {
    steps: number;
    active_minutes: number;
    cardio_points: number;
    sleep_hours: number;
  };
}
