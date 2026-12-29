export {
  SOURCE_PRIORITY,
} from './types.ts';
export type {
  DataSource,
  ActivityType,
  BiologicalSex,
  UserHealthProfile,
  NormalizedSegmentBase,
  PassiveMovementSegment,
  WorkoutSegment,
  SleepStagesMinutes,
  SleepSegment,
  VitalsEvent,
  NormalizedHealthEvent,
  RawHealthEvent,
  DailyHealthSummary,
  WeeklyHealthTrends,
} from './types.ts';

export {
  resolveStrideLengthM,
  calculateBasalCaloriesPerDay,
  getCardioPointsPerMinute,
  processRawEvent,
  getDailySummary,
  getWeeklyTrends,
  resetHealthStore,
  getHealthEventsSnapshot,
} from './monitoringService.ts';
export type { ProcessResult } from './monitoringService.ts';
