// src/services/healthKit.ts
import { CompletedWorkout } from "../types";

/**
 * HealthKit permission types for running workouts
 */
export type HealthKitPermission = "workouts" | "distance" | "heartRate";

/**
 * Raw HealthKit workout data structure (mock version)
 * TODO: Replace with actual HealthKit types from expo-health-kit when installed
 */
export interface HealthKitWorkoutRaw {
  uuid: string;
  startDate: string;
  endDate: string;
  workoutActivityType: number; // 37 = running
  totalDistance?: number; // meters
  totalEnergyBurned?: number; // kcal
  duration: number; // seconds
  metadata?: Record<string, unknown>;
}

/**
 * Heart rate sample from HealthKit
 */
export interface HealthKitHeartRateSample {
  startDate: string;
  endDate: string;
  value: number; // bpm
}

/**
 * Permission status returned by HealthKit
 */
export type PermissionStatus = "notDetermined" | "denied" | "authorized";

/**
 * Result of permission request
 */
export interface PermissionResult {
  workouts: PermissionStatus;
  distance: PermissionStatus;
  heartRate: PermissionStatus;
  allGranted: boolean;
}

// Mock flag - set to true to use mock data instead of real HealthKit
const USE_MOCK_DATA = true;

/**
 * Request read access to HealthKit data types needed for running workouts
 *
 * TODO: Implement real HealthKit integration:
 * - Install expo-health-kit package
 * - Use HealthKit.requestPermissions() for actual permission request
 * - Handle iOS-specific permission flow
 *
 * @returns Promise<PermissionResult> - Status of each permission type
 */
export async function requestPermissions(): Promise<PermissionResult> {
  if (USE_MOCK_DATA) {
    // Mock implementation - simulate successful permission grant
    console.log("[HealthKit Mock] Requesting permissions...");

    // Simulate async permission dialog
    await new Promise((resolve) => setTimeout(resolve, 500));

    console.log("[HealthKit Mock] Permissions granted (mock)");
    return {
      workouts: "authorized",
      distance: "authorized",
      heartRate: "authorized",
      allGranted: true,
    };
  }

  // TODO: Real implementation
  // import * as HealthKit from 'expo-health-kit';
  // const permissions = await HealthKit.requestPermissions({
  //   read: [
  //     HealthKit.HealthKitDataType.Workout,
  //     HealthKit.HealthKitDataType.DistanceWalkingRunning,
  //     HealthKit.HealthKitDataType.HeartRate,
  //   ],
  // });
  // return mapPermissionResult(permissions);

  throw new Error("HealthKit not available - install expo-health-kit");
}

/**
 * Check current permission status without prompting
 *
 * TODO: Implement with expo-health-kit getPermissionStatus()
 *
 * @returns Promise<PermissionResult>
 */
export async function checkPermissions(): Promise<PermissionResult> {
  if (USE_MOCK_DATA) {
    // Mock: return authorized status
    return {
      workouts: "authorized",
      distance: "authorized",
      heartRate: "authorized",
      allGranted: true,
    };
  }

  // TODO: Real implementation
  throw new Error("HealthKit not available - install expo-health-kit");
}

/**
 * Fetch running workouts from HealthKit within a date range
 *
 * TODO: Implement real HealthKit query:
 * - Use HealthKit.queryWorkouts() with workout type filter for running
 * - Handle pagination for large date ranges
 * - Include associated heart rate samples
 *
 * @param startDate - Start of date range (ISO string)
 * @param endDate - End of date range (ISO string)
 * @returns Promise<CompletedWorkout[]> - Array of workouts converted to app format
 */
export async function syncWorkouts(
  startDate: string,
  endDate: string
): Promise<CompletedWorkout[]> {
  if (USE_MOCK_DATA) {
    console.log(`[HealthKit Mock] Syncing workouts from ${startDate} to ${endDate}`);

    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 800));

    // Generate mock workouts for testing
    const mockRawWorkouts = generateMockHealthKitWorkouts(startDate, endDate);
    const completedWorkouts = mockRawWorkouts.map((raw) =>
      mapHealthKitWorkout(raw, getMockHeartRateForWorkout(raw))
    );

    console.log(`[HealthKit Mock] Found ${completedWorkouts.length} workouts`);
    return completedWorkouts;
  }

  // TODO: Real implementation
  // import * as HealthKit from 'expo-health-kit';
  // const workouts = await HealthKit.queryWorkouts({
  //   startDate: new Date(startDate),
  //   endDate: new Date(endDate),
  //   workoutActivityType: HealthKit.WorkoutActivityType.Running,
  // });
  //
  // const completedWorkouts = await Promise.all(
  //   workouts.map(async (workout) => {
  //     const heartRateSamples = await queryHeartRateForWorkout(workout);
  //     return mapHealthKitWorkout(workout, heartRateSamples);
  //   })
  // );
  // return completedWorkouts;

  throw new Error("HealthKit not available - install expo-health-kit");
}

/**
 * Convert a raw HealthKit workout to the app's CompletedWorkout format
 *
 * @param workout - Raw HealthKit workout data
 * @param heartRateSamples - Optional array of heart rate samples during workout
 * @returns CompletedWorkout - Converted workout in app format
 */
export function mapHealthKitWorkout(
  workout: HealthKitWorkoutRaw,
  heartRateSamples?: HealthKitHeartRateSample[]
): CompletedWorkout {
  // Convert distance from meters to km
  const distanceKm = workout.totalDistance
    ? workout.totalDistance / 1000
    : 0;

  // Convert duration from seconds to minutes
  const durationMinutes = workout.duration / 60;

  // Calculate pace (seconds per km)
  const averagePaceSecondsPerKm =
    distanceKm > 0 ? workout.duration / distanceKm : 0;

  // Calculate heart rate stats from samples
  let heartRate: { average: number; max: number } | undefined;
  if (heartRateSamples && heartRateSamples.length > 0) {
    const hrValues = heartRateSamples.map((s) => s.value);
    const avgHR = hrValues.reduce((sum, hr) => sum + hr, 0) / hrValues.length;
    const maxHR = Math.max(...hrValues);
    heartRate = {
      average: Math.round(avgHR),
      max: maxHR,
    };
  }

  // Extract date from startDate (YYYY-MM-DD format)
  const date = workout.startDate.split("T")[0];

  return {
    id: `hk_${workout.uuid}`,
    date,
    distanceKm: Math.round(distanceKm * 100) / 100, // Round to 2 decimal places
    durationMinutes: Math.round(durationMinutes * 10) / 10, // Round to 1 decimal
    averagePaceSecondsPerKm: Math.round(averagePaceSecondsPerKm),
    heartRate,
    source: "healthkit",
    linkedPlannedWorkoutId: undefined, // Will be linked by matching logic later
  };
}

// ============================================================================
// Mock Data Generation (for testing without real HealthKit)
// ============================================================================

/**
 * Generate mock HealthKit workouts for a date range
 * Creates realistic-looking running data for testing
 */
function generateMockHealthKitWorkouts(
  startDate: string,
  endDate: string
): HealthKitWorkoutRaw[] {
  const workouts: HealthKitWorkoutRaw[] = [];
  const start = new Date(startDate);
  const end = new Date(endDate);

  // Generate 2-4 workouts per week in the date range
  const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  const numWorkouts = Math.max(1, Math.floor(daysDiff / 3)); // ~1 workout every 3 days

  for (let i = 0; i < numWorkouts && i < 10; i++) {
    const workoutDate = new Date(start);
    workoutDate.setDate(start.getDate() + Math.floor((i * daysDiff) / numWorkouts));

    // Random workout characteristics
    const distance = 5000 + Math.random() * 15000; // 5-20 km in meters
    const paceMinPerKm = 4.5 + Math.random() * 2; // 4:30 - 6:30 min/km
    const duration = (distance / 1000) * paceMinPerKm * 60; // seconds

    workouts.push({
      uuid: `mock-${i}-${Date.now()}`,
      startDate: workoutDate.toISOString(),
      endDate: new Date(workoutDate.getTime() + duration * 1000).toISOString(),
      workoutActivityType: 37, // Running
      totalDistance: distance,
      duration: duration,
      totalEnergyBurned: Math.round(distance * 0.06), // Rough kcal estimate
    });
  }

  return workouts;
}

/**
 * Generate mock heart rate samples for a workout
 */
function getMockHeartRateForWorkout(
  workout: HealthKitWorkoutRaw
): HealthKitHeartRateSample[] {
  const samples: HealthKitHeartRateSample[] = [];
  const startTime = new Date(workout.startDate).getTime();
  const durationMs = workout.duration * 1000;

  // Generate heart rate samples every 5 seconds (simplified)
  const numSamples = Math.min(Math.floor(workout.duration / 5), 100);
  const baseHR = 130 + Math.random() * 20; // Base HR 130-150

  for (let i = 0; i < numSamples; i++) {
    const sampleTime = startTime + (i / numSamples) * durationMs;
    // Simulate HR variation during workout
    const variation = Math.sin((i / numSamples) * Math.PI) * 20; // Peak in middle
    const noise = (Math.random() - 0.5) * 10;
    const hr = Math.round(baseHR + variation + noise);

    samples.push({
      startDate: new Date(sampleTime).toISOString(),
      endDate: new Date(sampleTime + 5000).toISOString(),
      value: Math.max(100, Math.min(190, hr)), // Clamp to realistic range
    });
  }

  return samples;
}

/**
 * Check if HealthKit is available on this device
 * (iOS only, requires proper entitlements)
 *
 * TODO: Implement actual platform check
 */
export function isHealthKitAvailable(): boolean {
  if (USE_MOCK_DATA) {
    return true;
  }

  // TODO: Real implementation
  // import { Platform } from 'react-native';
  // import * as HealthKit from 'expo-health-kit';
  // return Platform.OS === 'ios' && HealthKit.isAvailable();

  return false;
}
