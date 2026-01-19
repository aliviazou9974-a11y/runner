// src/stores/planStore.ts
import { create } from "zustand";
import { TrainingPlan, PlannedWorkout, PaceZones, TrainingPhase } from "../types";
import { getDatabase } from "../services/database";
import { generateTrainingPlan } from "../services/planGenerator";
import { useUserStore } from "./userStore";

interface PlanState {
  plan: TrainingPlan | null;
  workouts: PlannedWorkout[];
  isLoading: boolean;
  loadPlan: () => Promise<void>;
  savePlan: (plan: TrainingPlan) => Promise<void>;
  updateWorkout: (workout: PlannedWorkout) => Promise<void>;
  moveWorkout: (workoutId: string, newDate: string) => Promise<void>;
  advanceWeek: () => Promise<void>;
  skipToNextPhase: () => Promise<{ success: boolean; message: string }>;
  getCurrentPhase: () => TrainingPhase | null;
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

  advanceWeek: async () => {
    const { plan } = get();
    if (!plan) return;

    const newWeek = Math.min(plan.currentWeek + 1, plan.weeks.length || 20);
    const db = getDatabase();
    await db.runAsync(
      "UPDATE training_plan SET current_week = ?, last_adjusted_at = ? WHERE id = ?",
      [newWeek, new Date().toISOString(), plan.id]
    );
    await get().loadPlan();
  },

  getCurrentPhase: () => {
    const { plan } = get();
    if (!plan || !plan.weeks || plan.weeks.length === 0) return null;

    const currentWeekPlan = plan.weeks.find((w) => w.weekNumber === plan.currentWeek);
    return currentWeekPlan?.phase || "base";
  },

  skipToNextPhase: async () => {
    const { plan, savePlan } = get();
    if (!plan) {
      return { success: false, message: "No training plan found" };
    }

    // Get user profile for regenerating the plan
    const profile = useUserStore.getState().profile;
    if (!profile) {
      return { success: false, message: "No user profile found" };
    }

    // Define phase order
    const phaseOrder: TrainingPhase[] = ["base", "build", "peak", "taper"];

    // Get current phase
    const currentWeek = plan.currentWeek || 1;
    const totalWeeks = plan.weeks?.length || 20;

    // Calculate phases (same logic as planGenerator)
    const taper = 2;
    const peak = Math.floor(totalWeeks * 0.2);
    const build = Math.floor(totalWeeks * 0.35);
    const base = totalWeeks - taper - peak - build;

    const phaseWeeks = {
      base: { start: 1, end: base },
      build: { start: base + 1, end: base + build },
      peak: { start: base + build + 1, end: base + build + peak },
      taper: { start: base + build + peak + 1, end: totalWeeks },
    };

    // Find current phase
    let currentPhase: TrainingPhase = "base";
    if (currentWeek <= phaseWeeks.base.end) currentPhase = "base";
    else if (currentWeek <= phaseWeeks.build.end) currentPhase = "build";
    else if (currentWeek <= phaseWeeks.peak.end) currentPhase = "peak";
    else currentPhase = "taper";

    // Find next phase
    const currentPhaseIndex = phaseOrder.indexOf(currentPhase);
    if (currentPhaseIndex === phaseOrder.length - 1) {
      return { success: false, message: "Already in the final phase (Taper)" };
    }

    const nextPhase = phaseOrder[currentPhaseIndex + 1];
    const nextPhaseStartWeek = phaseWeeks[nextPhase].start;

    // Regenerate the plan with the new current week
    const newPlan = generateTrainingPlan({
      marathonDate: profile.marathonDate,
      targetTimeSeconds: profile.targetTimeSeconds,
      currentWeeklyDistanceKm: 20,
      preferredTrainingDays: profile.preferredTrainingDays,
      runsPerWeek: profile.runsPerWeek ?? 4,
    });

    // Set the current week to the next phase start
    newPlan.currentWeek = nextPhaseStartWeek;

    // Save the regenerated plan
    await savePlan(newPlan);

    const phaseNames: Record<TrainingPhase, string> = {
      base: "Base Building",
      build: "Build",
      peak: "Peak",
      taper: "Taper",
    };

    return {
      success: true,
      message: `Advanced to ${phaseNames[nextPhase]} phase (Week ${nextPhaseStartWeek}). Plan regenerated with phase-appropriate workouts.`,
    };
  },
}));
