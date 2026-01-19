// src/types/index.ts

export type WorkoutType =
  | "easy"
  | "long"
  | "tempo"
  | "interval"
  | "strength"
  | "cross"
  | "rest";

export type WorkoutStatus =
  | "planned"
  | "completed"
  | "skipped"
  | "modified";

export type TrainingPhase =
  | "base"
  | "build"
  | "peak"
  | "taper";

export interface WorkoutSegment {
  id: string;
  description: string;
  distanceKm?: number;
  durationMinutes?: number;
  targetPaceSecondsPerKm?: number;
  type: "warmup" | "main" | "cooldown" | "recovery" | "interval";
}

export interface PlannedWorkout {
  id: string;
  date: string; // ISO date string YYYY-MM-DD
  type: WorkoutType;
  title: string;
  description: string;
  segments: WorkoutSegment[];
  totalDistanceKm: number;
  totalDurationMinutes: number;
  status: WorkoutStatus;
  aiGenerated?: boolean;
}

export interface CompletedWorkout {
  id: string;
  date: string;
  distanceKm: number;
  durationMinutes: number;
  averagePaceSecondsPerKm: number;
  heartRate?: {
    average: number;
    max: number;
  };
  source: "healthkit" | "manual";
  linkedPlannedWorkoutId?: string;
}

export interface PaceZones {
  recovery: number; // seconds per km
  easy: number;
  marathon: number;
  tempo: number;
  interval: number;
}

export interface WeekPlan {
  weekNumber: number;
  startDate: string;
  phase: TrainingPhase;
  totalDistanceKm: number;
  workouts: PlannedWorkout[];
}

export interface TrainingPlan {
  id: string;
  marathonDate: string;
  targetTimeSeconds: number;
  weeks: WeekPlan[];
  paceZones: PaceZones;
  currentWeek: number;
  createdAt: string;
  lastAdjustedAt: string;
}

export interface UserProfile {
  id: string;
  marathonDate: string;
  targetTimeSeconds: number;
  preferredTrainingDays: number[]; // 0-6, Sunday = 0
  runsPerWeek: number; // 3-6, how many running days per week
  accentColor: string;
  geminiApiKey?: string;
  onboardingCompleted: boolean;
}

export interface Exercise {
  id: string;
  name: string;
  description: string;
  reps?: number;
  sets?: number;
  durationSeconds?: number;
  imageUrl?: string;
}

export interface StrengthWorkout {
  id: string;
  title: string;
  focus: "lower" | "core" | "full";
  exercises: Exercise[];
  totalDurationMinutes: number;
}
