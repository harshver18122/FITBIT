import type { BiologicalSex, UserHealthProfile } from '../../src/features/health-monitoring/types.js';

export interface VercelReq {
  method?: string;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

export interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export function getQueryString(
  query: VercelReq['query'],
  key: string
): string | undefined {
  const val = query?.[key];
  if (Array.isArray(val)) return val[0];
  return val;
}

export function parseProfileFromQuery(query: VercelReq['query']): UserHealthProfile {
  const num = (k: string) => {
    const raw = getQueryString(query, k);
    if (!raw) return undefined;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const sexRaw = getQueryString(query, 'sex');
  const sex: BiologicalSex | undefined =
    sexRaw === 'male' || sexRaw === 'female' || sexRaw === 'other'
      ? sexRaw
      : undefined;

  return {
    weight_kg: num('weight_kg'),
    height_cm: num('height_cm'),
    age_years: num('age_years'),
    stride_length_m: num('stride_length_m'),
    max_hr_bpm: num('max_hr_bpm'),
    sex,
    goals: {
      steps: num('goal_steps'),
      active_minutes: num('goal_active_minutes'),
      cardio_points: num('goal_cardio_points'),
      sleep_hours: num('goal_sleep_hours'),
    },
  };
}
