import type {
  ActivityType,
  DailyHealthSummary,
  DataSource,
  NormalizedHealthEvent,
  PassiveMovementSegment,
  RawHealthEvent,
  SleepSegment,
  SleepStagesMinutes,
  UserHealthProfile,
  VitalsEvent,
  WeeklyHealthTrends,
  WorkoutSegment,
} from './types.ts';

const SOURCE_PRIORITY: Record<DataSource, number> = {
  wearable: 3,
  phone_sensor: 2,
  manual: 1,
};

const DEFAULT_WEIGHT_KG = 70;
const DEFAULT_HEIGHT_CM = 170;
const DEFAULT_AGE_YEARS = 30;
const DEFAULT_SEX = 'other';

const DEFAULT_GOALS = {
  steps: 10000,
  active_minutes: 30,
  cardio_points: 40,
  sleep_hours: 8,
};

const ACTIVITY_MET: Record<ActivityType, number> = {
  idle: 1.0,
  yoga: 2.8,
  walking: 3.3,
  brisk_walking: 4.5,
  strength: 5.5,
  cycling: 7.5,
  swimming: 8.0,
  running: 9.8,
  hiit: 10.5,
};

export interface ProcessResult {
  accepted: boolean;
  reason?: string;
  segments: NormalizedHealthEvent[];
}

function toIso(value: string | number): string {
  const ms = typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(ms)) {
    throw new Error(`Invalid timestamp: ${String(value)}`);
  }
  return new Date(ms).toISOString();
}

function toDateKeyUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function round(val: number, decimals: number = 2): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

/**
 * Estimates stride length (meters) from height & biological sex,
 * falling back safely when profile fields are missing.
 */
export function resolveStrideLengthM(profile: UserHealthProfile = {}): number {
  if (profile.stride_length_m && profile.stride_length_m > 0.3 && profile.stride_length_m < 2.0) {
    return profile.stride_length_m;
  }
  const heightCm =
    profile.height_cm && profile.height_cm >= 100 && profile.height_cm <= 240
      ? profile.height_cm
      : DEFAULT_HEIGHT_CM;
  const sex = profile.sex || DEFAULT_SEX;
  const ratio = sex === 'male' ? 0.415 : sex === 'female' ? 0.413 : 0.414;
  return round((heightCm / 100) * ratio, 3);
}

/**
 * Estimates Basal Metabolic Rate (kcal/day) using Mifflin-St Jeor equation
 * with safe defaults for missing profile fields.
 */
export function calculateBasalCaloriesPerDay(profile: UserHealthProfile = {}): number {
  const weightKg =
    profile.weight_kg && profile.weight_kg >= 25 && profile.weight_kg <= 300
      ? profile.weight_kg
      : DEFAULT_WEIGHT_KG;
  const heightCm =
    profile.height_cm && profile.height_cm >= 100 && profile.height_cm <= 240
      ? profile.height_cm
      : DEFAULT_HEIGHT_CM;
  const ageYears =
    profile.age_years && profile.age_years >= 13 && profile.age_years <= 110
      ? profile.age_years
      : DEFAULT_AGE_YEARS;
  const sex = profile.sex || DEFAULT_SEX;

  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;
  if (sex === 'male') return Math.round(base + 5);
  if (sex === 'female') return Math.round(base - 161);
  return Math.round(base - 78);
}

/**
 * Determines Cardio Points rate (0, 1, or 2 pts/min) from activity type,
 * pace, cadence, or heart-rate zone relative to max HR.
 */
export function getCardioPointsPerMinute(
  segment: WorkoutSegment,
  profile: UserHealthProfile = {}
): 0 | 1 | 2 {
  if (segment.activity_type === 'idle' || segment.activity_type === 'yoga') {
    return 0;
  }

  const age = profile.age_years ?? DEFAULT_AGE_YEARS;
  const maxHr = profile.max_hr_bpm ?? 220 - age;

  // 1. Heart-rate zone check (highest accuracy)
  if (segment.avg_hr_bpm && maxHr > 0) {
    const hrRatio = segment.avg_hr_bpm / maxHr;
    if (hrRatio >= 0.77) return 2; // Vigorous (Zone 4-5)
    if (hrRatio >= 0.57) return 1; // Moderate (Zone 2-3)
    return 0;
  }

  // 2. Running/walking pace check (min/km)
  if (segment.avg_pace_min_per_km && segment.avg_pace_min_per_km > 0) {
    if (segment.avg_pace_min_per_km <= 6.5) return 2; // Vigorous run/fast tempo
    if (segment.avg_pace_min_per_km <= 11.5) return 1; // Moderate walk/jog
    return 0;
  }

  // 3. Cadence check (steps/min)
  if (segment.cadence_spm && segment.cadence_spm > 0) {
    if (segment.cadence_spm >= 135) return 2;
    if (segment.cadence_spm >= 100) return 1;
    return 0;
  }

  // 4. Activity type fallback
  if (
    segment.activity_type === 'running' ||
    segment.activity_type === 'hiit' ||
    segment.activity_type === 'swimming' ||
    segment.activity_type === 'cycling'
  ) {
    return 2;
  }

  return 1;
}

/**
 * Splits any [startMs, endMs] interval across UTC midnight boundaries
 * so multi-day sessions (e.g. sleep 23:00 -> 07:00) aggregate accurately per date.
 */
function splitAcrossMidnight(
  startMs: number,
  endMs: number
): { startMs: number; endMs: number; ratio: number }[] {
  const totalMs = Math.max(1, endMs - startMs);
  const slices: { startMs: number; endMs: number; ratio: number }[] = [];
  let cursor = startMs;

  while (cursor < endMs) {
    const d = new Date(cursor);
    const nextMidnight = Date.UTC(
      d.getUTCFullYear(),
      d.getUTCMonth(),
      d.getUTCDate() + 1,
      0,
      0,
      0,
      0
    );
    const sliceEnd = Math.min(endMs, nextMidnight);
    slices.push({
      startMs: cursor,
      endMs: sliceEnd,
      ratio: (sliceEnd - cursor) / totalMs,
    });
    cursor = sliceEnd;
  }

  return slices;
}

/**
 * Resolves overlapping time segments within the same domain using source_priority
 * (wearable > phone_sensor > manual). Higher-priority segments win overlapping time;
 * lower-priority segments are trimmed or discarded to eliminate double-counting.
 */
function resolveOverlapsByPriority<T extends NormalizedHealthEvent>(
  segments: T[]
): T[] {
  // Sort highest priority first, then earliest start time
  const sorted = [...segments].sort((a, b) => {
    if (b.source_priority !== a.source_priority) {
      return b.source_priority - a.source_priority;
    }
    return Date.parse(a.start_time) - Date.parse(b.start_time);
  });

  const accepted: T[] = [];

  for (const seg of sorted) {
    const startMs = Date.parse(seg.start_time);
    const endMs = Date.parse(seg.end_time);
    if (endMs <= startMs) continue;

    // Collect remaining uncovered intervals after subtracting higher-priority accepted windows
    let uncovered: [number, number][] = [[startMs, endMs]];

    for (const existing of accepted) {
      const exStart = Date.parse(existing.start_time);
      const exEnd = Date.parse(existing.end_time);
      const nextUncovered: [number, number][] = [];

      for (const [uStart, uEnd] of uncovered) {
        if (exEnd <= uStart || exStart >= uEnd) {
          nextUncovered.push([uStart, uEnd]);
          continue;
        }
        if (exStart > uStart) {
          nextUncovered.push([uStart, exStart]);
        }
        if (exEnd < uEnd) {
          nextUncovered.push([exEnd, uEnd]);
        }
      }

      uncovered = nextUncovered;
      if (uncovered.length === 0) break;
    }

    const totalMs = endMs - startMs;
    for (const [uStart, uEnd] of uncovered) {
      const ratio = (uEnd - uStart) / totalMs;
      if (ratio <= 0.01) continue;

      if (seg.domain === 'passive_movement') {
        const pm = seg as PassiveMovementSegment;
        accepted.push({
          ...pm,
          start_time: new Date(uStart).toISOString(),
          end_time: new Date(uEnd).toISOString(),
          steps: Math.round(pm.steps * ratio),
          gps_distance_km:
            pm.gps_distance_km !== undefined
              ? round(pm.gps_distance_km * ratio, 3)
              : undefined,
        } as T);
      } else if (seg.domain === 'workout') {
        const wk = seg as WorkoutSegment;
        accepted.push({
          ...wk,
          start_time: new Date(uStart).toISOString(),
          end_time: new Date(uEnd).toISOString(),
          gps_distance_km:
            wk.gps_distance_km !== undefined
              ? round(wk.gps_distance_km * ratio, 3)
              : undefined,
        } as T);
      } else if (seg.domain === 'sleep') {
        const sl = seg as SleepSegment;
        accepted.push({
          ...sl,
          start_time: new Date(uStart).toISOString(),
          end_time: new Date(uEnd).toISOString(),
          stages: sl.stages
            ? {
                light: sl.stages.light ? Math.round(sl.stages.light * ratio) : 0,
                deep: sl.stages.deep ? Math.round(sl.stages.deep * ratio) : 0,
                rem: sl.stages.rem ? Math.round(sl.stages.rem * ratio) : 0,
                awake: sl.stages.awake ? Math.round(sl.stages.awake * ratio) : 0,
              }
            : undefined,
        } as T);
      } else {
        accepted.push(seg);
      }
    }
  }

  return accepted.sort(
    (a, b) => Date.parse(a.start_time) - Date.parse(b.start_time)
  );
}

// In-memory store (syncs with localStorage in browser when available)
let store: NormalizedHealthEvent[] = [];
let idSeq = 0;

function nextId(prefix: string): string {
  idSeq += 1;
  return `${prefix}-${Date.now()}-${idSeq}`;
}

export function resetHealthStore(): void {
  store = [];
  idSeq = 0;
}

export function getHealthEventsSnapshot(): NormalizedHealthEvent[] {
  return [...store];
}

/**
 * Real-time ingestion, validation, normalization, and midnight rollover splitting.
 */
export function processRawEvent(event: RawHealthEvent): ProcessResult {
  if (!event || !event.domain || !event.source) {
    return { accepted: false, reason: 'Missing required domain or source.', segments: [] };
  }

  const priority = SOURCE_PRIORITY[event.source];
  if (!priority) {
    return { accepted: false, reason: `Unsupported source: ${String(event.source)}`, segments: [] };
  }

  let startIso: string;
  let endIso: string;
  try {
    startIso = toIso(event.start_time);
    endIso =
      event.domain === 'vitals' && event.end_time === undefined
        ? startIso
        : toIso(event.end_time as string | number);
  } catch (err) {
    return {
      accepted: false,
      reason: err instanceof Error ? err.message : 'Invalid timestamp',
      segments: [],
    };
  }

  const startMs = Date.parse(startIso);
  const endMs = Date.parse(endIso);

  if (event.domain !== 'vitals' && endMs <= startMs) {
    return {
      accepted: false,
      reason: 'end_time must be after start_time.',
      segments: [],
    };
  }

  if (event.domain === 'vitals') {
    const vitals: VitalsEvent = {
      domain: 'vitals',
      id: event.id || nextId('vt'),
      start_time: startIso,
      end_time: endIso,
      source: event.source,
      source_priority: priority,
      heart_rate_bpm:
        event.heart_rate_bpm !== undefined && event.heart_rate_bpm >= 25 && event.heart_rate_bpm <= 240
          ? Math.round(event.heart_rate_bpm)
          : undefined,
      is_resting_hr: event.is_resting_hr,
      weight_kg:
        event.weight_kg !== undefined && event.weight_kg >= 20 && event.weight_kg <= 350
          ? round(event.weight_kg, 2)
          : undefined,
      spo2_pct:
        event.spo2_pct !== undefined && event.spo2_pct >= 50 && event.spo2_pct <= 100
          ? round(event.spo2_pct, 1)
          : undefined,
      blood_pressure:
        event.blood_pressure &&
        event.blood_pressure.systolic >= 60 &&
        event.blood_pressure.diastolic >= 30
          ? event.blood_pressure
          : undefined,
    };
    store.push(vitals);
    return { accepted: true, segments: [vitals] };
  }

  if (event.domain === 'passive_movement' && (!Number.isFinite(event.steps) || event.steps < 0)) {
    return { accepted: false, reason: 'Steps must be a non-negative number.', segments: [] };
  }

  // Split across UTC midnight boundaries for accurate daily rollovers
  const slices = splitAcrossMidnight(startMs, endMs);
  const produced: NormalizedHealthEvent[] = [];

  for (const slice of slices) {
    const sliceStart = new Date(slice.startMs).toISOString();
    const sliceEnd = new Date(slice.endMs).toISOString();

    if (event.domain === 'passive_movement') {
      produced.push({
        domain: 'passive_movement',
        id: event.id ? `${event.id}-${slice.startMs}` : nextId('pm'),
        start_time: sliceStart,
        end_time: sliceEnd,
        source: event.source,
        source_priority: priority,
        steps: Math.round(event.steps * slice.ratio),
        gps_distance_km:
          event.gps_distance_km !== undefined
            ? round(event.gps_distance_km * slice.ratio, 3)
            : undefined,
      });
    } else if (event.domain === 'workout') {
      produced.push({
        domain: 'workout',
        id: event.id ? `${event.id}-${slice.startMs}` : nextId('wk'),
        start_time: sliceStart,
        end_time: sliceEnd,
        source: event.source,
        source_priority: priority,
        activity_type: event.activity_type,
        gps_distance_km:
          event.gps_distance_km !== undefined
            ? round(event.gps_distance_km * slice.ratio, 3)
            : undefined,
        avg_pace_min_per_km: event.avg_pace_min_per_km,
        cadence_spm: event.cadence_spm,
        avg_hr_bpm: event.avg_hr_bpm,
      });
    } else if (event.domain === 'sleep') {
      produced.push({
        domain: 'sleep',
        id: event.id ? `${event.id}-${slice.startMs}` : nextId('sl'),
        start_time: sliceStart,
        end_time: sliceEnd,
        source: event.source,
        source_priority: priority,
        stages: event.stages
          ? {
              light: event.stages.light ? Math.round(event.stages.light * slice.ratio) : 0,
              deep: event.stages.deep ? Math.round(event.stages.deep * slice.ratio) : 0,
              rem: event.stages.rem ? Math.round(event.stages.rem * slice.ratio) : 0,
              awake: event.stages.awake ? Math.round(event.stages.awake * slice.ratio) : 0,
            }
          : undefined,
      });
    }
  }

  store.push(...produced);
  return { accepted: true, segments: produced };
}

/**
 * Computes a deduplicated daily health summary across all 4 domains.
 */
export function getDailySummary(
  date: string,
  profile: UserHealthProfile = {}
): DailyHealthSummary {
  const dayStartKey = date.slice(0, 10);
  const weightKg =
    profile.weight_kg && profile.weight_kg >= 25 && profile.weight_kg <= 300
      ? profile.weight_kg
      : DEFAULT_WEIGHT_KG;
  const heightM =
    (profile.height_cm && profile.height_cm >= 100 && profile.height_cm <= 240
      ? profile.height_cm
      : DEFAULT_HEIGHT_CM) / 100;
  const strideM = resolveStrideLengthM(profile);
  const basalCalories = calculateBasalCaloriesPerDay(profile);

  const dayEvents = store.filter(
    (ev) => toDateKeyUtc(Date.parse(ev.start_time)) === dayStartKey
  );

  // 1. Passive Movement (priority-deduplicated)
  const passiveSegments = resolveOverlapsByPriority(
    dayEvents.filter((e): e is PassiveMovementSegment => e.domain === 'passive_movement')
  );
  const steps = passiveSegments.reduce((sum, s) => sum + s.steps, 0);
  const passiveDistanceKm = passiveSegments.reduce(
    (sum, s) =>
      sum +
      (s.gps_distance_km !== undefined
        ? s.gps_distance_km
        : (s.steps * strideM) / 1000),
    0
  );
  const passiveActiveCalories = steps * 0.04 * (weightKg / 70);

  // 2. Workouts & Intensity (priority-deduplicated, idle filtered out)
  const workoutSegments = resolveOverlapsByPriority(
    dayEvents.filter((e): e is WorkoutSegment => e.domain === 'workout')
  );
  let activeMinutes = 0;
  let cardioPoints = 0;
  let workoutActiveCalories = 0;
  let workoutGpsDistanceKm = 0;

  for (const wk of workoutSegments) {
    if (wk.activity_type === 'idle') continue;
    const durationMin =
      (Date.parse(wk.end_time) - Date.parse(wk.start_time)) / 60_000;
    if (durationMin <= 0) continue;

    activeMinutes += durationMin;
    cardioPoints += durationMin * getCardioPointsPerMinute(wk, profile);
    const met = ACTIVITY_MET[wk.activity_type] ?? 3.5;
    workoutActiveCalories += (met - 1) * weightKg * (durationMin / 60);
    if (wk.gps_distance_km !== undefined) {
      workoutGpsDistanceKm += wk.gps_distance_km;
    }
  }

  // 3. Sleep & Recovery (priority-deduplicated)
  const sleepSegments = resolveOverlapsByPriority(
    dayEvents.filter((e): e is SleepSegment => e.domain === 'sleep')
  );
  let sleepTotalMin = 0;
  let sleepAwakeMin = 0;
  let hasStages = false;
  const stagesAcc: SleepStagesMinutes = { light: 0, deep: 0, rem: 0, awake: 0 };

  for (const sl of sleepSegments) {
    const durationMin =
      (Date.parse(sl.end_time) - Date.parse(sl.start_time)) / 60_000;
    sleepTotalMin += Math.max(0, durationMin);
    if (sl.stages) {
      hasStages = true;
      stagesAcc.light += sl.stages.light ?? 0;
      stagesAcc.deep += sl.stages.deep ?? 0;
      stagesAcc.rem += sl.stages.rem ?? 0;
      stagesAcc.awake += sl.stages.awake ?? 0;
      sleepAwakeMin += sl.stages.awake ?? 0;
    }
  }

  const sleepEfficiency =
    sleepTotalMin > 0
      ? round(((sleepTotalMin - sleepAwakeMin) / sleepTotalMin) * 100, 1)
      : null;

  // 4. Body Vitals (pick latest readings, highest priority wins ties)
  const vitalEvents = dayEvents
    .filter((e): e is VitalsEvent => e.domain === 'vitals')
    .sort((a, b) => {
      if (b.source_priority !== a.source_priority) {
        return b.source_priority - a.source_priority;
      }
      return Date.parse(b.start_time) - Date.parse(a.start_time);
    });

  const hrValues = vitalEvents
    .map((v) => v.heart_rate_bpm)
    .filter((v): v is number => v !== undefined);
  const restingHrCandidates = vitalEvents
    .filter((v) => v.is_resting_hr && v.heart_rate_bpm !== undefined)
    .map((v) => v.heart_rate_bpm as number);

  const latestWeight =
    vitalEvents.find((v) => v.weight_kg !== undefined)?.weight_kg ?? null;
  const effectiveWeightForBmi = latestWeight ?? (profile.weight_kg ?? null);
  const bmi =
    effectiveWeightForBmi !== null
      ? round(effectiveWeightForBmi / (heightM * heightM), 1)
      : null;

  const activeCalories = round(passiveActiveCalories + workoutActiveCalories, 0);

  return {
    date: dayStartKey,
    steps,
    distance_km: round(Math.max(passiveDistanceKm, workoutGpsDistanceKm), 2),
    active_minutes: Math.round(activeMinutes),
    cardio_points: Math.round(cardioPoints),
    basal_calories: basalCalories,
    active_calories: activeCalories,
    total_calories: basalCalories + activeCalories,
    sleep_hours: round(sleepTotalMin / 60, 2),
    sleep_efficiency: sleepEfficiency,
    sleep_stages: hasStages ? stagesAcc : null,
    resting_hr:
      restingHrCandidates.length > 0
        ? Math.round(
            restingHrCandidates.reduce((a, b) => a + b, 0) /
              restingHrCandidates.length
          )
        : hrValues.length > 0
        ? Math.min(...hrValues)
        : null,
    hr_min: hrValues.length > 0 ? Math.min(...hrValues) : null,
    hr_max: hrValues.length > 0 ? Math.max(...hrValues) : null,
    hr_avg:
      hrValues.length > 0
        ? Math.round(hrValues.reduce((a, b) => a + b, 0) / hrValues.length)
        : null,
    weight_kg: latestWeight,
    bmi,
    spo2_pct: vitalEvents.find((v) => v.spo2_pct !== undefined)?.spo2_pct ?? null,
    blood_pressure:
      vitalEvents.find((v) => v.blood_pressure !== undefined)?.blood_pressure ?? null,
  };
}

/**
 * Computes 7-day rolling averages and goal completion percentages ending on `endDate`.
 */
export function getWeeklyTrends(
  endDate: string,
  profile: UserHealthProfile = {}
): WeeklyHealthTrends {
  const endMs = Date.parse(`${endDate.slice(0, 10)}T00:00:00.000Z`);
  if (!Number.isFinite(endMs)) {
    throw new Error(`Invalid endDate: ${endDate}`);
  }

  const dates: string[] = [];
  for (let i = 6; i >= 0; i--) {
    dates.push(toDateKeyUtc(endMs - i * 86_400_000));
  }

  const dailySummaries = dates.map((d) => getDailySummary(d, profile));
  const avg = (vals: number[]) =>
    vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;

  const restingHrs = dailySummaries
    .map((s) => s.resting_hr)
    .filter((v): v is number => v !== null);

  const avgSteps = round(avg(dailySummaries.map((s) => s.steps)), 0);
  const avgDistance = round(avg(dailySummaries.map((s) => s.distance_km)), 2);
  const avgActiveMin = round(avg(dailySummaries.map((s) => s.active_minutes)), 1);
  const avgCardioPts = round(avg(dailySummaries.map((s) => s.cardio_points)), 1);
  const avgTotalCal = round(avg(dailySummaries.map((s) => s.total_calories)), 0);
  const avgSleepHrs = round(avg(dailySummaries.map((s) => s.sleep_hours)), 2);

  const goals = {
    steps: profile.goals?.steps ?? DEFAULT_GOALS.steps,
    active_minutes: profile.goals?.active_minutes ?? DEFAULT_GOALS.active_minutes,
    cardio_points: profile.goals?.cardio_points ?? DEFAULT_GOALS.cardio_points,
    sleep_hours: profile.goals?.sleep_hours ?? DEFAULT_GOALS.sleep_hours,
  };

  return {
    end_date: dates[dates.length - 1],
    dates,
    daily_summaries: dailySummaries,
    averages: {
      steps: avgSteps,
      distance_km: avgDistance,
      active_minutes: avgActiveMin,
      cardio_points: avgCardioPts,
      total_calories: avgTotalCal,
      sleep_hours: avgSleepHrs,
      resting_hr: restingHrs.length > 0 ? Math.round(avg(restingHrs)) : null,
    },
    goal_completion_pct: {
      steps: round((avgSteps / Math.max(1, goals.steps)) * 100, 1),
      active_minutes: round((avgActiveMin / Math.max(1, goals.active_minutes)) * 100, 1),
      cardio_points: round((avgCardioPts / Math.max(1, goals.cardio_points)) * 100, 1),
      sleep_hours: round((avgSleepHrs / Math.max(1, goals.sleep_hours)) * 100, 1),
    },
  };
}
