import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeMovementMetrics,
  MovementMetrics,
  MovementUserProfile,
} from './calculations';
import {
  detectAvailableSensorSource,
  requestStepTrackingPermission,
  startStepSensorListener,
  StepPermissionState,
  StepSensorSource,
} from './sensorAdapter';
import {
  clearDailyRecord,
  DailyStepRecord,
  getLocalDateKey,
  loadDailyRecord,
  recordCumulativeHardwareCounter,
  recordDeduplicatedStepDelta,
  saveDailyRecord,
} from './storage';

export interface StepTrackerState extends MovementMetrics {
  dateKey: string;
  activeDurationSec: number;
  permissionState: StepPermissionState;
  sensorSource: StepSensorSource;
  isTracking: boolean;
  startTracking: () => Promise<boolean>;
  stopTracking: () => void;
  addManualSteps: (steps: number, durationSec?: number) => number;
  resetToday: () => void;
}

/**
 * Clean hook to bind live step tracking & movement calculations
 * (steps, distanceKm, caloriesBurned, paceFormatted, cadenceSpm)
 * directly to any existing React UI component.
 */
export function useStepTracker(profile: MovementUserProfile): StepTrackerState {
  const [record, setRecord] = useState<DailyStepRecord>(() =>
    loadDailyRecord(getLocalDateKey())
  );
  const [permissionState, setPermissionState] =
    useState<StepPermissionState>('prompt');
  const [sensorSource, setSensorSource] = useState<StepSensorSource>(() =>
    detectAvailableSensorSource()
  );
  const [isTracking, setIsTracking] = useState(false);

  const stopRef = useRef<(() => void) | null>(null);
  const recordRef = useRef<DailyStepRecord>(record);
  recordRef.current = record;

  // Roll over automatically if the day changes while the app stays open
  useEffect(() => {
    const interval = window.setInterval(() => {
      const today = getLocalDateKey();
      if (recordRef.current.dateKey !== today) {
        setRecord(loadDailyRecord(today));
      }
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const stopTracking = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
    setIsTracking(false);
    saveDailyRecord(recordRef.current);
  }, []);

  const startTracking = useCallback(async (): Promise<boolean> => {
    const perm = await requestStepTrackingPermission();
    setPermissionState(perm);
    if (perm !== 'granted') return false;

    stopRef.current?.();

    const listener = startStepSensorListener(
      (event) => {
        if (typeof event.cumulativeCounter === 'number') {
          const { record: updated } = recordCumulativeHardwareCounter(
            event.cumulativeCounter,
            event.endMs
          );
          setRecord(updated);
          return;
        }
        const { record: updated } = recordDeduplicatedStepDelta({
          startMs: event.startMs,
          endMs: event.endMs,
          steps: event.deltaSteps,
          source: event.source,
        });
        setRecord(updated);
      },
      () => {
        // Persist latest state before screen-off / background suspension
        saveDailyRecord(recordRef.current);
      }
    );

    stopRef.current = listener.stop;
    setSensorSource(listener.source);
    setIsTracking(listener.source !== 'none');
    return listener.source !== 'none';
  }, []);

  useEffect(() => {
    return () => {
      stopRef.current?.();
    };
  }, []);

  const addManualSteps = useCallback((steps: number, durationSec: number = 60) => {
    const endMs = Date.now();
    const startMs = endMs - Math.max(1, durationSec) * 1000;
    const { record: updated, acceptedSteps } = recordDeduplicatedStepDelta({
      startMs,
      endMs,
      steps,
      source: 'manual',
    });
    setRecord(updated);
    return acceptedSteps;
  }, []);

  const resetToday = useCallback(() => {
    const key = getLocalDateKey();
    clearDailyRecord(key);
    setRecord(loadDailyRecord(key));
  }, []);

  const metrics = useMemo(
    () =>
      computeMovementMetrics({
        steps: record.totalSteps,
        durationSec: record.activeDurationSec,
        profile,
      }),
    [record.totalSteps, record.activeDurationSec, profile]
  );

  return {
    ...metrics,
    dateKey: record.dateKey,
    activeDurationSec: record.activeDurationSec,
    permissionState,
    sensorSource,
    isTracking,
    startTracking,
    stopTracking,
    addManualSteps,
    resetToday,
  };
}
