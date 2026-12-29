import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import {
  getDailySummary,
  getWeeklyTrends,
  processRawEvent,
  resetHealthStore,
} from '../monitoringService.ts';

describe('health-monitoring service', () => {
  beforeEach(() => {
    resetHealthStore();
  });

  it('deduplicates overlapping steps using source priority (wearable > phone_sensor > manual)', () => {
    // Lower priority phone sensor: 1000 steps over 08:00-09:00
    processRawEvent({
      domain: 'passive_movement',
      source: 'phone_sensor',
      start_time: '2026-12-29T08:00:00.000Z',
      end_time: '2026-12-29T09:00:00.000Z',
      steps: 1000,
    });
    // Manual entry overlapping same hour: 1200 steps (lowest priority)
    processRawEvent({
      domain: 'passive_movement',
      source: 'manual',
      start_time: '2026-12-29T08:00:00.000Z',
      end_time: '2026-12-29T09:00:00.000Z',
      steps: 1200,
    });
    // Wearable overlapping 08:30-09:30: 1500 steps (highest priority)
    processRawEvent({
      domain: 'passive_movement',
      source: 'wearable',
      start_time: '2026-12-29T08:30:00.000Z',
      end_time: '2026-12-29T09:30:00.000Z',
      steps: 1500,
    });

    const summary = getDailySummary('2026-12-29');
    // Expected: 500 steps from phone (08:00-08:30) + 1500 steps from wearable (08:30-09:30) = 2000
    assert.equal(summary.steps, 2000);
  });

  it('splits overnight sleep sessions cleanly across midnight rollover', () => {
    processRawEvent({
      domain: 'sleep',
      source: 'wearable',
      start_time: '2026-12-28T22:00:00.000Z',
      end_time: '2026-12-29T06:00:00.000Z',
      stages: { light: 240, deep: 120, rem: 80, awake: 40 },
    });

    const day1 = getDailySummary('2026-12-28');
    const day2 = getDailySummary('2026-12-29');

    assert.equal(day1.sleep_hours, 2);
    assert.equal(day2.sleep_hours, 6);
    assert.ok(day2.sleep_efficiency !== null && day2.sleep_efficiency > 90);
    assert.deepEqual(day1.sleep_stages?.deep, 30);
    assert.deepEqual(day2.sleep_stages?.deep, 90);
  });

  it('handles missing profile fields with safe fallbacks', () => {
    processRawEvent({
      domain: 'passive_movement',
      source: 'phone_sensor',
      start_time: '2026-12-29T10:00:00.000Z',
      end_time: '2026-12-29T10:30:00.000Z',
      steps: 3000,
    });
    processRawEvent({
      domain: 'vitals',
      source: 'manual',
      start_time: '2026-12-29T07:00:00.000Z',
      heart_rate_bpm: 64,
      is_resting_hr: true,
    });

    const summary = getDailySummary('2026-12-29', {}); // Empty profile
    assert.ok(summary.distance_km > 2 && summary.distance_km < 2.3);
    assert.ok(summary.basal_calories > 1400);
    assert.equal(summary.total_calories, summary.basal_calories + summary.active_calories);
    assert.equal(summary.resting_hr, 64);
    assert.equal(summary.bmi, null);
  });

  it('filters out idle workouts and scores moderate vs vigorous Cardio Points', () => {
    // 30 min idle -> 0 active min, 0 cardio pts
    processRawEvent({
      domain: 'workout',
      source: 'phone_sensor',
      start_time: '2026-12-29T06:00:00.000Z',
      end_time: '2026-12-29T06:30:00.000Z',
      activity_type: 'idle',
    });
    // 20 min brisk walk -> 20 active min, 20 cardio pts (1 pt/min)
    processRawEvent({
      domain: 'workout',
      source: 'wearable',
      start_time: '2026-12-29T07:00:00.000Z',
      end_time: '2026-12-29T07:20:00.000Z',
      activity_type: 'brisk_walking',
      cadence_spm: 118,
    });
    // 15 min running -> 15 active min, 30 cardio pts (2 pts/min)
    processRawEvent({
      domain: 'workout',
      source: 'wearable',
      start_time: '2026-12-29T18:00:00.000Z',
      end_time: '2026-12-29T18:15:00.000Z',
      activity_type: 'running',
      avg_hr_bpm: 162,
      gps_distance_km: 3.1,
    });

    const summary = getDailySummary('2026-12-29', { weight_kg: 72, height_cm: 175, age_years: 28 });
    assert.equal(summary.active_minutes, 35);
    assert.equal(summary.cardio_points, 50);
    assert.equal(summary.distance_km, 3.1);
  });

  it('aggregates 7-day rolling averages and goal completion percentages', () => {
    processRawEvent({
      domain: 'passive_movement',
      source: 'wearable',
      start_time: '2026-12-29T09:00:00.000Z',
      end_time: '2026-12-29T10:00:00.000Z',
      steps: 7000,
    });
    processRawEvent({
      domain: 'vitals',
      source: 'wearable',
      start_time: '2026-12-29T08:00:00.000Z',
      weight_kg: 70,
      spo2_pct: 98,
      blood_pressure: { systolic: 118, diastolic: 76 },
    });

    const trends = getWeeklyTrends('2026-12-29', {
      height_cm: 175,
      goals: { steps: 10000, active_minutes: 30, cardio_points: 40, sleep_hours: 8 },
    });

    assert.equal(trends.dates.length, 7);
    assert.equal(trends.averages.steps, 1000);
    assert.equal(trends.goal_completion_pct.steps, 10);
    assert.equal(trends.daily_summaries[6].bmi, 22.9);
    assert.equal(trends.daily_summaries[6].spo2_pct, 98);
    assert.deepEqual(trends.daily_summaries[6].blood_pressure, {
      systolic: 118,
      diastolic: 76,
    });
  });
});
