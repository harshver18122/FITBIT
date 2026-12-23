export interface StepTimeInterval {
  startMs: number;
  endMs: number;
  steps: number;
  source: 'native-sensor' | 'web-motion' | 'health-sync' | 'manual';
}

export interface DailyStepRecord {
  dateKey: string; // YYYY-MM-DD (local device timezone)
  totalSteps: number;
  activeDurationSec: number;
  intervals: StepTimeInterval[];
  /** Last raw cumulative hardware counter value (Android TYPE_STEP_COUNTER). */
  lastHardwareCounter: number | null;
  /** Timestamp of the last recorded hardware sample for reboot detection. */
  lastUpdatedMs: number;
}

const STORAGE_PREFIX = 'fitmind_steps_v1_';
const MAX_STORED_INTERVALS = 400;

export function getLocalDateKey(tsMs: number = Date.now()): string {
  const d = new Date(tsMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createEmptyDailyRecord(dateKey: string = getLocalDateKey()): DailyStepRecord {
  return {
    dateKey,
    totalSteps: 0,
    activeDurationSec: 0,
    intervals: [],
    lastHardwareCounter: null,
    lastUpdatedMs: Date.now(),
  };
}

/**
 * Storage interface allowing seamless swap to SQLite, SharedPreferences,
 * or Capacitor Preferences on Android/iOS without changing tracking logic.
 */
export interface StepStorageDriver {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const defaultDriver: StepStorageDriver = {
  getItem(key) {
    try {
      return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
    } catch {
      // Ignore quota errors on constrained devices
    }
  },
  removeItem(key) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  },
};

export function loadDailyRecord(
  dateKey: string = getLocalDateKey(),
  driver: StepStorageDriver = defaultDriver
): DailyStepRecord {
  const raw = driver.getItem(`${STORAGE_PREFIX}${dateKey}`);
  if (!raw) return createEmptyDailyRecord(dateKey);
  try {
    const parsed = JSON.parse(raw) as DailyStepRecord;
    return {
      ...createEmptyDailyRecord(dateKey),
      ...parsed,
      intervals: Array.isArray(parsed.intervals) ? parsed.intervals : [],
    };
  } catch {
    return createEmptyDailyRecord(dateKey);
  }
}

export function saveDailyRecord(
  record: DailyStepRecord,
  driver: StepStorageDriver = defaultDriver
): void {
  const trimmed: DailyStepRecord = {
    ...record,
    lastUpdatedMs: Date.now(),
    intervals: record.intervals.slice(-MAX_STORED_INTERVALS),
  };
  driver.setItem(`${STORAGE_PREFIX}${record.dateKey}`, JSON.stringify(trimmed));
}

export function clearDailyRecord(
  dateKey: string = getLocalDateKey(),
  driver: StepStorageDriver = defaultDriver
): void {
  driver.removeItem(`${STORAGE_PREFIX}${dateKey}`);
}

/**
 * Returns the fraction (0..1) of [startMs, endMs] that does NOT overlap
 * any previously stored interval. Prevents double-counting when background
 * syncs (Health Connect / HealthKit) overlap live sensor samples.
 */
function nonOverlappingRatio(
  existing: StepTimeInterval[],
  startMs: number,
  endMs: number
): number {
  const duration = Math.max(1, endMs - startMs);
  let overlapMs = 0;

  for (const iv of existing) {
    const ovStart = Math.max(startMs, iv.startMs);
    const ovEnd = Math.min(endMs, iv.endMs);
    if (ovEnd > ovStart) {
      overlapMs += ovEnd - ovStart;
    }
  }

  return Math.max(0, Math.min(1, 1 - overlapMs / duration));
}

/**
 * Records a step delta safely with timestamp deduplication.
 * Returns the updated DailyStepRecord and the actual accepted delta.
 */
export function recordDeduplicatedStepDelta(
  interval: StepTimeInterval,
  driver: StepStorageDriver = defaultDriver
): { record: DailyStepRecord; acceptedSteps: number } {
  const dateKey = getLocalDateKey(interval.endMs);
  const current = loadDailyRecord(dateKey, driver);

  if (interval.steps <= 0 || interval.endMs <= interval.startMs) {
    return { record: current, acceptedSteps: 0 };
  }

  const ratio = nonOverlappingRatio(
    current.intervals,
    interval.startMs,
    interval.endMs
  );

  // Reject fully overlapping duplicate windows
  if (ratio <= 0.05) {
    return { record: current, acceptedSteps: 0 };
  }

  const acceptedSteps = Math.round(interval.steps * ratio);
  if (acceptedSteps <= 0) {
    return { record: current, acceptedSteps: 0 };
  }

  const addedDurationSec = Math.max(
    1,
    Math.round(((interval.endMs - interval.startMs) / 1000) * ratio)
  );

  const next: DailyStepRecord = {
    ...current,
    totalSteps: current.totalSteps + acceptedSteps,
    activeDurationSec: current.activeDurationSec + addedDurationSec,
    intervals: [...current.intervals, { ...interval, steps: acceptedSteps }],
    lastUpdatedMs: Date.now(),
  };

  saveDailyRecord(next, driver);
  return { record: next, acceptedSteps };
}

/**
 * Handles cumulative hardware counters (Android Sensor.TYPE_STEP_COUNTER).
 * Automatically detects device reboots when counter < lastHardwareCounter
 * and computes only the safe incremental delta.
 */
export function recordCumulativeHardwareCounter(
  cumulativeCount: number,
  timestampMs: number = Date.now(),
  driver: StepStorageDriver = defaultDriver
): { record: DailyStepRecord; acceptedSteps: number } {
  const dateKey = getLocalDateKey(timestampMs);
  const current = loadDailyRecord(dateKey, driver);

  if (current.lastHardwareCounter === null) {
    const initialized: DailyStepRecord = {
      ...current,
      lastHardwareCounter: cumulativeCount,
      lastUpdatedMs: timestampMs,
    };
    saveDailyRecord(initialized, driver);
    return { record: initialized, acceptedSteps: 0 };
  }

  // Reboot detection: hardware counter reset below previous baseline
  const delta =
    cumulativeCount < current.lastHardwareCounter
      ? cumulativeCount
      : cumulativeCount - current.lastHardwareCounter;

  if (delta <= 0) {
    return { record: current, acceptedSteps: 0 };
  }

  const startMs = Math.max(current.lastUpdatedMs, timestampMs - 60_000);
  const { record, acceptedSteps } = recordDeduplicatedStepDelta(
    {
      startMs,
      endMs: timestampMs,
      steps: delta,
      source: 'native-sensor',
    },
    driver
  );

  const finalized: DailyStepRecord = {
    ...record,
    lastHardwareCounter: cumulativeCount,
  };
  saveDailyRecord(finalized, driver);
  return { record: finalized, acceptedSteps };
}
