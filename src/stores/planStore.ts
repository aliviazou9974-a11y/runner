// src/stores/planStore.ts
import { create } from "zustand";
import { TrainingPlan, PlannedWorkout, PaceZones } from "../types";
import { getDatabase } from "../services/database";

interface PlanState {
  plan: TrainingPlan | null;
  workouts: PlannedWorkout[];
  isLoading: boolean;
  loadPlan: () => Promise<void>;
  savePlan: (plan: TrainingPlan) => Promise<void>;
  updateWorkout: (workout: PlannedWorkout) => Promise<void>;
  moveWorkout: (workoutId: string, newDate: string) => Promise<void>;
}

export const usePlanStore = create<PlanState>((set, get) => ({
  plan: null,
  workouts: [],
  isLoading: true,

  loadPlan: async () => {
    const db = getDatabase();
    const planRow = await db.getFirstAsync<any>(
      "SELECT * FROM training_plan ORDER BY created_at DESC LIMIT 1"
    );

    if (!planRow) {
      set({ plan: null, workouts: [], isLoading: false });
      return;
    }

    const workoutRows = await db.getAllAsync<any>(
      "SELECT * FROM planned_workout WHERE plan_id = ? ORDER BY date ASC",
      [planRow.id]
    );

    const workouts: PlannedWorkout[] = workoutRows.map((row) => ({
      id: row.id,
      date: row.date,
      type: row.type,
      title: row.title,
      description: row.description,
      segments: JSON.parse(row.segments),
      totalDistanceKm: row.total_distance_km,
      totalDurationMinutes: row.total_duration_minutes,
      status: row.status,
      aiGenerated: row.ai_generated === 1,
    }));

    set({
      plan: {
        id: planRow.id,
        marathonDate: planRow.marathon_date,
        targetTimeSeconds: planRow.target_time_seconds,
        paceZones: JSON.parse(planRow.pace_zones),
        currentWeek: planRow.current_week,
        createdAt: planRow.created_at,
        lastAdjustedAt: planRow.last_adjusted_at,
        weeks: [],
      },
      workouts,
      isLoading: false,
    });
  },

  savePlan: async (plan: TrainingPlan) => {
    const db = getDatabase();

    await db.runAsync(
      `INSERT OR REPLACE INTO training_plan
        (id, marathon_date, target_time_seconds, pace_zones, current_week, created_at, last_adjusted_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        plan.id,
        plan.marathonDate,
        plan.targetTimeSeconds,
        JSON.stringify(plan.paceZones),
        plan.currentWeek,
        plan.createdAt,
        plan.lastAdjustedAt,
      ]
    );

    // Save all workouts
    for (const week of plan.weeks) {
      for (const workout of week.workouts) {
        await db.runAsync(
          `INSERT OR REPLACE INTO planned_workout
            (id, plan_id, date, type, title, description, segments, total_distance_km, total_duration_minutes, status, ai_generated)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            workout.id,
            plan.id,
            workout.date,
            workout.type,
            workout.title,
            workout.description,
            JSON.stringify(workout.segments),
            workout.totalDistanceKm,
            workout.totalDurationMinutes,
            workout.status,
            workout.aiGenerated ? 1 : 0,
          ]
        );
      }
    }

    // Extract all workouts from weeks for the store
    const allWorkouts: PlannedWorkout[] = [];
    for (const week of plan.weeks) {
      allWorkouts.push(...week.workouts);
    }

    set({ plan, workouts: allWorkouts });
  },

  updateWorkout: async (workout: PlannedWorkout) => {
    const db = getDatabase();
    await db.runAsync(
      `UPDATE planned_workout SET
        date = ?, type = ?, title = ?, description = ?, segments = ?,
        total_distance_km = ?, total_duration_minutes = ?, status = ?, ai_generated = ?
      WHERE id = ?`,
      [
        workout.date,
        workout.type,
        workout.title,
        workout.description,
        JSON.stringify(workout.segments),
        workout.totalDistanceKm,
        workout.totalDurationMinutes,
        workout.status,
        workout.aiGenerated ? 1 : 0,
        workout.id,
      ]
    );
    await get().loadPlan();
  },

  moveWorkout: async (workoutId: string, newDate: string) => {
    const db = getDatabase();
    await db.runAsync(
      "UPDATE planned_workout SET date = ? WHERE id = ?",
      [newDate, workoutId]
    );
    await get().loadPlan();
  },
}));
