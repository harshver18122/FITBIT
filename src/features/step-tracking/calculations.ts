export type UserGender = 'male' | 'female' | 'other';

export interface MovementUserProfile {
  weightKg: number;
  heightCm: number;
  gender?: UserGender;
  /** Optional explicit override in meters (e.g. calibrated stride). */
  strideLengthM?: number;
}

export interface MovementInput {
  steps: number;
  durationSec: number;
  profile: MovementUserProfile;
}

export interface MovementMetrics {
  steps: number;
  strideLengthM: number;
  distanceMeters: number;
  distanceKm: number;
  cadenceSpm: number;
  caloriesBurned: number;
  speedKmh: number;
  paceSecPerKm: number;
  paceFormatted: string;
}

/**
 * Estimates walking/light-jog stride length in meters from user height.
 * Formula based on anthropometric ratios (height × 0.415 male, 0.413 female, 0.414 neutral).
 */
export function estimateStrideLengthMeters(
  heightCm: number,
  gender: UserGender = 'other'
): number {
  const safeHeightCm = Math.max(120, Math.min(230, heightCm || 170));
  const ratio = gender === 'male' ? 0.415 : gender === 'female' ? 0.413 : 0.414;
  return Number(((safeHeightCm / 100) * ratio).toFixed(3));
}

/**
 * Converts raw step count to distance in meters and kilometers.
 */
export function calculateDistance(
  steps: number,
  strideLengthM: number
): { distanceMeters: number; distanceKm: number } {
  const safeSteps = Math.max(0, steps);
  const safeStride = Math.max(0.4, Math.min(1.8, strideLengthM));
  const distanceMeters = safeSteps * safeStride;
  return {
    distanceMeters: Number(distanceMeters.toFixed(1)),
    distanceKm: Number((distanceMeters / 1000).toFixed(3)),
  };
}

/**
 * Calculates step cadence in steps per minute (SPM).
 */
export function calculateCadenceSpm(steps: number, durationSec: number): number {
  if (steps <= 0 || durationSec <= 0) return 0;
  return Math.round((steps / durationSec) * 60);
}

/**
 * Estimates MET (Metabolic Equivalent of Task) from cadence (steps/min).
 * Derived from ACSM walking/running energy expenditure bands.
 */
export function estimateMetFromCadence(cadenceSpm: number): number {
  if (cadenceSpm <= 0) return 1.0;
  if (cadenceSpm < 60) return 2.0; // Very slow stroll
  if (cadenceSpm < 80) return 2.8; // Slow walking
  if (cadenceSpm < 100) return 3.3; // Casual walking
  if (cadenceSpm < 120) return 3.8; // Brisk walking
  if (cadenceSpm < 140) return 5.0; // Power walking / slow jog
  if (cadenceSpm < 160) return 7.5; // Jogging
  return 9.8; // Running
}

/**
 * Calculates calories burned using MET × weightKg × durationHours,
 * adjusted slightly by height-based body frame factor.
 */
export function calculateCaloriesBurned(params: {
  steps: number;
  durationSec: number;
  weightKg: number;
  heightCm: number;
  cadenceSpm?: number;
}): number {
  const { steps, durationSec, weightKg, heightCm } = params;
  if (steps <= 0 || durationSec <= 0) return 0;

  const safeWeightKg = Math.max(30, Math.min(250, weightKg || 70));
  const safeHeightM = Math.max(1.2, Math.min(2.3, (heightCm || 170) / 100));
  const cadenceSpm =
    params.cadenceSpm ?? calculateCadenceSpm(steps, durationSec);

  const met = estimateMetFromCadence(cadenceSpm);
  const hours = durationSec / 3600;
  // Subtle frame normalization around 1.70m reference height
  const heightFactor = Math.min(1.12, Math.max(0.9, safeHeightM / 1.7));

  const metCalories = met * safeWeightKg * hours * heightFactor;
  return Number(metCalories.toFixed(1));
}

/**
 * Calculates active speed (km/h) and formatted pace (mm:ss /km).
 */
export function calculateActivePace(
  distanceKm: number,
  durationSec: number
): { speedKmh: number; paceSecPerKm: number; paceFormatted: string } {
  if (distanceKm <= 0.005 || durationSec <= 0) {
    return { speedKmh: 0, paceSecPerKm: 0, paceFormatted: '--:-- /km' };
  }

  const speedKmh = Number((distanceKm / (durationSec / 3600)).toFixed(2));
  const paceSecPerKm = Math.round(durationSec / distanceKm);
  const mins = Math.floor(paceSecPerKm / 60);
  const secs = paceSecPerKm % 60;

  // Guard against unrealistically slow idle paces
  if (mins > 59) {
    return { speedKmh, paceSecPerKm, paceFormatted: '--:-- /km' };
  }

  return {
    speedKmh,
    paceSecPerKm,
    paceFormatted: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} /km`,
  };
}

/**
 * One-shot helper combining stride, distance, cadence, calories, and pace.
 */
export function computeMovementMetrics(input: MovementInput): MovementMetrics {
  const { steps, durationSec, profile } = input;
  const strideLengthM =
    profile.strideLengthM ??
    estimateStrideLengthMeters(profile.heightCm, profile.gender);
  const { distanceMeters, distanceKm } = calculateDistance(steps, strideLengthM);
  const cadenceSpm = calculateCadenceSpm(steps, durationSec);
  const caloriesBurned = calculateCaloriesBurned({
    steps,
    durationSec,
    weightKg: profile.weightKg,
    heightCm: profile.heightCm,
    cadenceSpm,
  });
  const { speedKmh, paceSecPerKm, paceFormatted } = calculateActivePace(
    distanceKm,
    durationSec
  );

  return {
    steps: Math.max(0, Math.round(steps)),
    strideLengthM,
    distanceMeters,
    distanceKm,
    cadenceSpm,
    caloriesBurned,
    speedKmh,
    paceSecPerKm,
    paceFormatted,
  };
}
