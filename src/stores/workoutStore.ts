// src/stores/workoutStore.ts
import { create } from "zustand";
import { CompletedWorkout } from "../types";
import { getDatabase } from "../services/database";

interface WorkoutState {
  completedWorkouts: CompletedWorkout[];
  isLoading: boolean;
  isSyncingHealthKit: boolean;
  lastHealthKitSync: string | null;
  loadCompletedWorkouts: () => Promise<void>;
  addCompletedWorkout: (workout: CompletedWorkout) => Promise<void>;
  getWorkoutsInRange: (startDate: string, endDate: string) => CompletedWorkout[];
  syncHealthKitWorkouts: (workouts: CompletedWorkout[]) => Promise<number>;
  setHealthKitSyncing: (syncing: boolean) => void;
}

export const useWorkoutStore = create<WorkoutState>((set, get) => ({
  completedWorkouts: [],
  isLoading: true,
  isSyncingHealthKit: false,
  lastHealthKitSync: null,

  loadCompletedWorkouts: async () => {
    const db = getDatabase();
    const rows = await db.getAllAsync<any>(
      "SELECT * FROM completed_workout ORDER BY date DESC"
    );

    const workouts: CompletedWorkout[] = rows.map((row) => ({
      id: row.id,
      date: row.date,
      distanceKm: row.distance_km,
      durationMinutes: row.duration_minutes,
      averagePaceSecondsPerKm: row.average_pace_seconds_per_km,
      heartRate: row.heart_rate_avg
        ? { average: row.heart_rate_avg, max: row.heart_rate_max }
        : undefined,
      source: row.source,
      linkedPlannedWorkoutId: row.linked_planned_workout_id,
    }));

    set({ completedWorkouts: workouts, isLoading: false });
  },

  addCompletedWorkout: async (workout: CompletedWorkout) => {
    const db = getDatabase();
    await db.runAsync(
      `INSERT INTO completed_workout
        (id, date, distance_km, duration_minutes, average_pace_seconds_per_km, heart_rate_avg, heart_rate_max, source, linked_planned_workout_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        workout.id,
        workout.date,
        workout.distanceKm,
        workout.durationMinutes,
        workout.averagePaceSecondsPerKm,
        workout.heartRate?.average ?? null,
        workout.heartRate?.max ?? null,
        workout.source,
        workout.linkedPlannedWorkoutId ?? null,
      ]
    );
    await get().loadCompletedWorkouts();
  },

  getWorkoutsInRange: (startDate: string, endDate: string) => {
    return get().completedWorkouts.filter(
      (w) => w.date >= startDate && w.date <= endDate
    );
  },

  /**
   * Sync workouts from HealthKit into the local database
   * Filters out duplicates based on workout ID
   * @param workouts - Array of completed workouts from HealthKit
   * @returns Number of new workouts added
   */
  syncHealthKitWorkouts: async (workouts: CompletedWorkout[]) => {
    const { completedWorkouts, addCompletedWorkout } = get();
    const existingIds = new Set(completedWorkouts.map((w) => w.id));

    // Filter out workouts that already exist
    const newWorkouts = workouts.filter((w) => !existingIds.has(w.id));

    // Add each new workout to the database
    for (const workout of newWorkouts) {
      await addCompletedWorkout(workout);
    }

    // Update last sync timestamp
    set({ lastHealthKitSync: new Date().toISOString() });

    console.log(
      `[WorkoutStore] HealthKit sync complete: ${newWorkouts.length} new workouts added`
    );

    return newWorkouts.length;
  },

  /**
   * Update HealthKit syncing state
   */
  setHealthKitSyncing: (syncing: boolean) => {
    set({ isSyncingHealthKit: syncing });
  },
}));
