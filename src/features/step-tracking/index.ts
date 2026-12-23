export {
  estimateStrideLengthMeters,
  calculateDistance,
  calculateCadenceSpm,
  estimateMetFromCadence,
  calculateCaloriesBurned,
  calculateActivePace,
  computeMovementMetrics,
} from './calculations';
export type {
  UserGender,
  MovementUserProfile,
  MovementInput,
  MovementMetrics,
} from './calculations';

export {
  getLocalDateKey,
  createEmptyDailyRecord,
  loadDailyRecord,
  saveDailyRecord,
  clearDailyRecord,
  recordDeduplicatedStepDelta,
  recordCumulativeHardwareCounter,
} from './storage';
export type {
  StepTimeInterval,
  DailyStepRecord,
  StepStorageDriver,
} from './storage';

export {
  detectAvailableSensorSource,
  requestStepTrackingPermission,
  startStepSensorListener,
} from './sensorAdapter';
export type {
  StepPermissionState,
  StepSensorSource,
  StepDeltaEvent,
} from './sensorAdapter';

export { useStepTracker } from './useStepTracker';
export type { StepTrackerState } from './useStepTracker';
