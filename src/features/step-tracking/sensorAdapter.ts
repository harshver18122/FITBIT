export type StepPermissionState =
  | 'granted'
  | 'denied'
  | 'prompt'
  | 'unsupported';

export type StepSensorSource =
  | 'android-native'
  | 'ios-coremotion'
  | 'web-accelerometer'
  | 'none';

export interface StepDeltaEvent {
  deltaSteps: number;
  startMs: number;
  endMs: number;
  /** Present when provided by cumulative hardware counter (TYPE_STEP_COUNTER). */
  cumulativeCounter?: number;
  source: 'native-sensor' | 'web-motion';
}

interface NativeStepBridge {
  requestPermission?: () => Promise<boolean>;
  startListening?: (
    onStep: (payload: {
      deltaSteps?: number;
      cumulativeCounter?: number;
      startMs?: number;
      endMs?: number;
    }) => void
  ) => Promise<void> | void;
  stopListening?: () => Promise<void> | void;
}

declare global {
  interface Window {
    /** Optional Android bridge backed by SensorManager / Health Connect. */
    AndroidStepSensor?: NativeStepBridge;
    /** Optional iOS bridge backed by Core Motion (CMPedometer) / HealthKit. */
    iOSStepSensor?: NativeStepBridge;
  }
}

export function detectAvailableSensorSource(): StepSensorSource {
  if (typeof window === 'undefined') return 'none';
  if (window.AndroidStepSensor?.startListening) return 'android-native';
  if (window.iOSStepSensor?.startListening) return 'ios-coremotion';
  if ('DeviceMotionEvent' in window) return 'web-accelerometer';
  return 'none';
}

/**
 * Requests runtime activity/motion permission:
 * - Android: ACTIVITY_RECOGNITION via native bridge (SensorManager / Health Connect)
 * - iOS 13+: DeviceMotionEvent.requestPermission() or CMPedometer bridge
 */
export async function requestStepTrackingPermission(): Promise<StepPermissionState> {
  if (typeof window === 'undefined') return 'unsupported';

  if (window.AndroidStepSensor?.requestPermission) {
    const granted = await window.AndroidStepSensor.requestPermission();
    return granted ? 'granted' : 'denied';
  }

  if (window.iOSStepSensor?.requestPermission) {
    const granted = await window.iOSStepSensor.requestPermission();
    return granted ? 'granted' : 'denied';
  }

  if ('DeviceMotionEvent' in window) {
    const dm = DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof dm.requestPermission === 'function') {
      try {
        const result = await dm.requestPermission();
        return result === 'granted' ? 'granted' : 'denied';
      } catch {
        return 'denied';
      }
    }
    return 'granted';
  }

  return 'unsupported';
}

/**
 * Starts listening for hardware step events and persists continuity across
 * screen-off / background visibility transitions.
 * Returns a cleanup stop() function.
 */
export function startStepSensorListener(
  onDelta: (event: StepDeltaEvent) => void,
  onVisibilityPersist?: () => void
): { source: StepSensorSource; stop: () => void } {
  const source = detectAvailableSensorSource();

  // Persist buffered deltas when screen turns off or app backgrounds
  const handleVisibility = () => {
    if (document.visibilityState === 'hidden') {
      onVisibilityPersist?.();
    }
  };
  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('pagehide', handleVisibility);

  // 1. Native Android (SensorManager / Health Connect)
  if (source === 'android-native' && window.AndroidStepSensor?.startListening) {
    void window.AndroidStepSensor.startListening((payload) => {
      const now = Date.now();
      onDelta({
        deltaSteps: payload.deltaSteps ?? 0,
        cumulativeCounter: payload.cumulativeCounter,
        startMs: payload.startMs ?? now - 1000,
        endMs: payload.endMs ?? now,
        source: 'native-sensor',
      });
    });

    return {
      source,
      stop: () => {
        void window.AndroidStepSensor?.stopListening?.();
        document.removeEventListener('visibilitychange', handleVisibility);
        window.removeEventListener('pagehide', handleVisibility);
      },
    };
  }

  // 2. Native iOS (Core Motion CMPedometer / HealthKit)
  if (source === 'ios-coremotion' && window.iOSStepSensor?.startListening) {
    void window.iOSStepSensor.startListening((payload) => {
      const now = Date.now();
      onDelta({
        deltaSteps: payload.deltaSteps ?? 0,
        cumulativeCounter: payload.cumulativeCounter,
        startMs: payload.startMs ?? now - 1000,
        endMs: payload.endMs ?? now,
        source: 'native-sensor',
      });
    });

    return {
      source,
      stop: () => {
        void window.iOSStepSensor?.stopListening?.();
        document.removeEventListener('visibilitychange', handleVisibility);
        window.removeEventListener('pagehide', handleVisibility);
      },
    };
  }

  // 3. Web/PWA Accelerometer peak-detection fallback (DeviceMotionEvent)
  if (source === 'web-accelerometer') {
    let lastStepMs = 0;
    let smoothedMag = 9.81;
    let wasAboveThreshold = false;
    const STEP_THRESHOLD = 11.4; // m/s^2 peak above gravity
    const MIN_STEP_GAP_MS = 280; // Max ~214 steps/min human cadence guard

    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc || acc.x === null || acc.y === null || acc.z === null) return;

      const rawMag = Math.sqrt(acc.x * acc.x + acc.y * acc.y + acc.z * acc.z);
      // Low-pass exponential smoothing to reject micro-jitter
      smoothedMag = smoothedMag * 0.72 + rawMag * 0.28;

      const now = Date.now();
      if (smoothedMag > STEP_THRESHOLD && !wasAboveThreshold) {
        if (now - lastStepMs >= MIN_STEP_GAP_MS) {
          const startMs = lastStepMs > 0 ? lastStepMs : now - 500;
          lastStepMs = now;
          onDelta({
            deltaSteps: 1,
            startMs,
            endMs: now,
            source: 'web-motion',
          });
        }
        wasAboveThreshold = true;
      } else if (smoothedMag < STEP_THRESHOLD - 1.1) {
        wasAboveThreshold = false;
      }
    };

    window.addEventListener('devicemotion', onMotion);

    return {
      source,
      stop: () => {
        window.removeEventListener('devicemotion', onMotion);
        document.removeEventListener('visibilitychange', handleVisibility);
        window.removeEventListener('pagehide', handleVisibility);
      },
    };
  }

  return {
    source: 'none',
    stop: () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handleVisibility);
    },
  };
}
