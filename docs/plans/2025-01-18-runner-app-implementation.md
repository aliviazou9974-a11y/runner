# Runner Training App - Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a personalized marathon training app with HealthKit sync, smart plan adjustments, and AI assistant.

**Architecture:** React Native + Expo app with local SQLite storage, HealthKit integration for Apple Watch data, and Gemini API for AI assistant. All data stays on device.

**Tech Stack:** Expo SDK 52, React Native, expo-sqlite, expo-health-kit, zustand (state), react-native-reanimated (animations), nativewind (styling)

---

## Phase 1: Project Setup

### Task 1.1: Initialize Expo Project

**Files:**
- Create: `/Users/feifeimac/Vibe Coding/runner/` (project root)

**Step 1: Create Expo project**

```bash
cd "/Users/feifeimac/Vibe Coding/runner"
npx create-expo-app@latest . --template blank-typescript
```

**Step 2: Verify project created**

```bash
ls -la
```
Expected: See `package.json`, `app.json`, `App.tsx`, etc.

**Step 3: Commit**

```bash
git init
git add .
git commit -m "chore: initialize expo project"
```

---

### Task 1.2: Install Core Dependencies

**Step 1: Install navigation**

```bash
npx expo install @react-navigation/native @react-navigation/bottom-tabs @react-navigation/native-stack react-native-screens react-native-safe-area-context
```

**Step 2: Install UI/styling**

```bash
npx expo install nativewind tailwindcss react-native-reanimated react-native-gesture-handler
```

**Step 3: Install storage and state**

```bash
npx expo install expo-sqlite zustand
```

**Step 4: Install utilities**

```bash
npx expo install date-fns uuid expo-crypto
```

**Step 5: Commit**

```bash
git add .
git commit -m "chore: install core dependencies"
```

---

### Task 1.3: Configure NativeWind (Tailwind CSS)

**Files:**
- Create: `tailwind.config.js`
- Create: `global.css`
- Modify: `app.json`
- Modify: `babel.config.js`

**Step 1: Create tailwind.config.js**

```javascript
// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#FF6B35",
        secondary: "#2E4057",
        background: "#FAFAFA",
        surface: "#FFFFFF",
        text: "#1A1A1A",
        textSecondary: "#6B7280",
        success: "#10B981",
        warning: "#F59E0B",
        error: "#EF4444",
      },
    },
  },
  plugins: [],
};
```

**Step 2: Create global.css**

```css
/* global.css */
@tailwind base;
@tailwind components;
@tailwind utilities;
```

**Step 3: Update babel.config.js**

```javascript
// babel.config.js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
  };
};
```

**Step 4: Create metro.config.js**

```javascript
// metro.config.js
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: "./global.css" });
```

**Step 5: Create nativewind-env.d.ts**

```typescript
/// <reference types="nativewind/types" />
```

**Step 6: Commit**

```bash
git add .
git commit -m "chore: configure nativewind for tailwind styling"
```

---

### Task 1.4: Create Project Structure

**Step 1: Create directory structure**

```bash
mkdir -p src/{components,screens,navigation,services,hooks,stores,types,utils,constants}
mkdir -p src/components/{ui,workout,calendar,dashboard}
mkdir -p src/screens/{onboarding,home,workout,dashboard,settings,assistant}
```

**Step 2: Commit**

```bash
git add .
git commit -m "chore: create project directory structure"
```

---

## Phase 2: Types and Data Models

### Task 2.1: Define Core Types

**Files:**
- Create: `src/types/index.ts`

**Step 1: Create types file**

```typescript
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
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: add core type definitions"
```

---

### Task 2.2: Create Database Schema and Service

**Files:**
- Create: `src/services/database.ts`

**Step 1: Create database service**

```typescript
// src/services/database.ts
import * as SQLite from "expo-sqlite";

let db: SQLite.SQLiteDatabase;

export async function initDatabase(): Promise<void> {
  db = await SQLite.openDatabaseAsync("runner.db");

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS user_profile (
      id TEXT PRIMARY KEY,
      marathon_date TEXT NOT NULL,
      target_time_seconds INTEGER NOT NULL,
      preferred_training_days TEXT NOT NULL,
      accent_color TEXT NOT NULL DEFAULT '#FF6B35',
      gemini_api_key TEXT,
      onboarding_completed INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS training_plan (
      id TEXT PRIMARY KEY,
      marathon_date TEXT NOT NULL,
      target_time_seconds INTEGER NOT NULL,
      pace_zones TEXT NOT NULL,
      current_week INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      last_adjusted_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS planned_workout (
      id TEXT PRIMARY KEY,
      plan_id TEXT NOT NULL,
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      segments TEXT NOT NULL,
      total_distance_km REAL NOT NULL,
      total_duration_minutes INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'planned',
      ai_generated INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (plan_id) REFERENCES training_plan(id)
    );

    CREATE TABLE IF NOT EXISTS completed_workout (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      distance_km REAL NOT NULL,
      duration_minutes REAL NOT NULL,
      average_pace_seconds_per_km REAL NOT NULL,
      heart_rate_avg INTEGER,
      heart_rate_max INTEGER,
      source TEXT NOT NULL,
      linked_planned_workout_id TEXT,
      FOREIGN KEY (linked_planned_workout_id) REFERENCES planned_workout(id)
    );

    CREATE INDEX IF NOT EXISTS idx_planned_workout_date ON planned_workout(date);
    CREATE INDEX IF NOT EXISTS idx_completed_workout_date ON completed_workout(date);
  `);
}

export function getDatabase(): SQLite.SQLiteDatabase {
  if (!db) {
    throw new Error("Database not initialized. Call initDatabase() first.");
  }
  return db;
}
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: add database schema and initialization"
```

---

## Phase 3: State Management

### Task 3.1: Create Zustand Stores

**Files:**
- Create: `src/stores/userStore.ts`
- Create: `src/stores/planStore.ts`
- Create: `src/stores/workoutStore.ts`

**Step 1: Create user store**

```typescript
// src/stores/userStore.ts
import { create } from "zustand";
import { UserProfile } from "../types";
import { getDatabase } from "../services/database";

interface UserState {
  profile: UserProfile | null;
  isLoading: boolean;
  loadProfile: () => Promise<void>;
  saveProfile: (profile: Partial<UserProfile>) => Promise<void>;
  setGeminiApiKey: (key: string) => Promise<void>;
}

export const useUserStore = create<UserState>((set, get) => ({
  profile: null,
  isLoading: true,

  loadProfile: async () => {
    const db = getDatabase();
    const result = await db.getFirstAsync<any>(
      "SELECT * FROM user_profile LIMIT 1"
    );

    if (result) {
      set({
        profile: {
          id: result.id,
          marathonDate: result.marathon_date,
          targetTimeSeconds: result.target_time_seconds,
          preferredTrainingDays: JSON.parse(result.preferred_training_days),
          accentColor: result.accent_color,
          geminiApiKey: result.gemini_api_key,
          onboardingCompleted: result.onboarding_completed === 1,
        },
        isLoading: false,
      });
    } else {
      set({ profile: null, isLoading: false });
    }
  },

  saveProfile: async (profileData) => {
    const db = getDatabase();
    const existing = get().profile;

    if (existing) {
      await db.runAsync(
        `UPDATE user_profile SET
          marathon_date = ?,
          target_time_seconds = ?,
          preferred_training_days = ?,
          accent_color = ?,
          gemini_api_key = ?,
          onboarding_completed = ?
        WHERE id = ?`,
        [
          profileData.marathonDate ?? existing.marathonDate,
          profileData.targetTimeSeconds ?? existing.targetTimeSeconds,
          JSON.stringify(profileData.preferredTrainingDays ?? existing.preferredTrainingDays),
          profileData.accentColor ?? existing.accentColor,
          profileData.geminiApiKey ?? existing.geminiApiKey ?? null,
          profileData.onboardingCompleted ?? existing.onboardingCompleted ? 1 : 0,
          existing.id,
        ]
      );
    } else {
      const id = `user_${Date.now()}`;
      await db.runAsync(
        `INSERT INTO user_profile (id, marathon_date, target_time_seconds, preferred_training_days, accent_color, gemini_api_key, onboarding_completed)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          profileData.marathonDate!,
          profileData.targetTimeSeconds!,
          JSON.stringify(profileData.preferredTrainingDays ?? [1, 2, 3, 4, 5, 6]),
          profileData.accentColor ?? "#FF6B35",
          profileData.geminiApiKey ?? null,
          profileData.onboardingCompleted ? 1 : 0,
        ]
      );
    }

    await get().loadProfile();
  },

  setGeminiApiKey: async (key: string) => {
    await get().saveProfile({ geminiApiKey: key });
  },
}));
```

**Step 2: Create plan store**

```typescript
// src/stores/planStore.ts
import { create } from "zustand";
import { TrainingPlan, PlannedWorkout, PaceZones } from "../types";
import { getDatabase } from "../services/database";

interface PlanState {
  plan: TrainingPlan | null;
  isLoading: boolean;
  loadPlan: () => Promise<void>;
  savePlan: (plan: TrainingPlan) => Promise<void>;
  updateWorkout: (workout: PlannedWorkout) => Promise<void>;
  moveWorkout: (workoutId: string, newDate: string) => Promise<void>;
}

export const usePlanStore = create<PlanState>((set, get) => ({
  plan: null,
  isLoading: true,

  loadPlan: async () => {
    const db = getDatabase();
    const planRow = await db.getFirstAsync<any>(
      "SELECT * FROM training_plan ORDER BY created_at DESC LIMIT 1"
    );

    if (!planRow) {
      set({ plan: null, isLoading: false });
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
        weeks: [], // Will be computed from workouts
      },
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

    set({ plan });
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
```

**Step 3: Create workout store**

```typescript
// src/stores/workoutStore.ts
import { create } from "zustand";
import { CompletedWorkout } from "../types";
import { getDatabase } from "../services/database";

interface WorkoutState {
  completedWorkouts: CompletedWorkout[];
  isLoading: boolean;
  loadCompletedWorkouts: () => Promise<void>;
  addCompletedWorkout: (workout: CompletedWorkout) => Promise<void>;
  getWorkoutsInRange: (startDate: string, endDate: string) => CompletedWorkout[];
}

export const useWorkoutStore = create<WorkoutState>((set, get) => ({
  completedWorkouts: [],
  isLoading: true,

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
}));
```

**Step 4: Commit**

```bash
git add .
git commit -m "feat: add zustand stores for state management"
```

---

## Phase 4: Utility Functions

### Task 4.1: Create Pace Calculator

**Files:**
- Create: `src/utils/paceCalculator.ts`

**Step 1: Create pace calculator**

```typescript
// src/utils/paceCalculator.ts
import { PaceZones } from "../types";

/**
 * Calculate pace zones based on target marathon time
 * @param targetTimeSeconds - Target marathon finish time in seconds
 * @returns PaceZones object with seconds per km for each zone
 */
export function calculatePaceZones(targetTimeSeconds: number): PaceZones {
  const marathonDistanceKm = 42.195;
  const marathonPace = targetTimeSeconds / marathonDistanceKm;

  return {
    recovery: Math.round(marathonPace + 90), // +90s per km
    easy: Math.round(marathonPace + 60),     // +60s per km
    marathon: Math.round(marathonPace),       // target pace
    tempo: Math.round(marathonPace - 20),     // -20s per km
    interval: Math.round(marathonPace - 50),  // -50s per km
  };
}

/**
 * Format pace from seconds per km to "M:SS" string
 */
export function formatPace(secondsPerKm: number): string {
  const minutes = Math.floor(secondsPerKm / 60);
  const seconds = Math.round(secondsPerKm % 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/**
 * Parse pace string "M:SS" to seconds per km
 */
export function parsePace(paceString: string): number {
  const [minutes, seconds] = paceString.split(":").map(Number);
  return minutes * 60 + seconds;
}

/**
 * Format time from seconds to "H:MM:SS" or "M:SS"
 */
export function formatTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.round(totalSeconds % 60);

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/**
 * Parse time string to seconds
 */
export function parseTime(timeString: string): number {
  const parts = timeString.split(":").map(Number);
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return parts[0] * 60 + parts[1];
}

/**
 * Get pace description for workout type
 */
export function getPaceDescription(
  type: "easy" | "long" | "tempo" | "interval" | "recovery",
  paceZones: PaceZones
): string {
  const paceMap = {
    easy: paceZones.easy,
    long: paceZones.easy + 15, // slightly slower than easy
    tempo: paceZones.tempo,
    interval: paceZones.interval,
    recovery: paceZones.recovery,
  };
  return `${formatPace(paceMap[type])}/km`;
}
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: add pace calculator utilities"
```

---

### Task 4.2: Create Date Utilities

**Files:**
- Create: `src/utils/dateUtils.ts`

**Step 1: Create date utilities**

```typescript
// src/utils/dateUtils.ts
import {
  format,
  addDays,
  startOfWeek,
  endOfWeek,
  differenceInWeeks,
  differenceInDays,
  parseISO,
  isToday,
  isBefore,
  isAfter,
} from "date-fns";

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "yyyy-MM-dd");
}

export function formatDisplayDate(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "EEE, MMM d");
}

export function formatFullDate(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "EEEE, MMMM d, yyyy");
}

export function getWeekDates(date: Date): Date[] {
  const start = startOfWeek(date, { weekStartsOn: 1 }); // Monday
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function getWeeksUntil(targetDate: string): number {
  return differenceInWeeks(parseISO(targetDate), new Date());
}

export function getDaysUntil(targetDate: string): number {
  return differenceInDays(parseISO(targetDate), new Date());
}

export function isTodayDate(date: string): boolean {
  return isToday(parseISO(date));
}

export function isPastDate(date: string): boolean {
  return isBefore(parseISO(date), new Date()) && !isToday(parseISO(date));
}

export function isFutureDate(date: string): boolean {
  return isAfter(parseISO(date), new Date());
}

export function getWeekNumber(startDate: string, currentDate: string): number {
  return differenceInWeeks(parseISO(currentDate), parseISO(startDate)) + 1;
}
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: add date utility functions"
```

---

## Phase 5: Plan Generation Algorithm

### Task 5.1: Create Plan Generator Service

**Files:**
- Create: `src/services/planGenerator.ts`

**Step 1: Create plan generator**

```typescript
// src/services/planGenerator.ts
import { addDays, startOfWeek, format, differenceInWeeks } from "date-fns";
import {
  TrainingPlan,
  WeekPlan,
  PlannedWorkout,
  WorkoutSegment,
  TrainingPhase,
  PaceZones,
} from "../types";
import { calculatePaceZones } from "../utils/paceCalculator";

interface GeneratePlanOptions {
  marathonDate: string;
  targetTimeSeconds: number;
  currentWeeklyDistanceKm: number;
  preferredTrainingDays: number[];
}

export function generateTrainingPlan(options: GeneratePlanOptions): TrainingPlan {
  const { marathonDate, targetTimeSeconds, currentWeeklyDistanceKm, preferredTrainingDays } = options;

  const paceZones = calculatePaceZones(targetTimeSeconds);
  const weeksUntilRace = differenceInWeeks(new Date(marathonDate), new Date());
  const totalWeeks = Math.min(Math.max(weeksUntilRace, 8), 20);

  const phases = calculatePhases(totalWeeks);
  const weeks: WeekPlan[] = [];

  let currentWeekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  let baseDistance = Math.max(currentWeeklyDistanceKm, 20);

  for (let weekNum = 1; weekNum <= totalWeeks; weekNum++) {
    const phase = getPhaseForWeek(weekNum, phases);
    const weekDistance = calculateWeekDistance(weekNum, totalWeeks, baseDistance, phase);

    const weekPlan = generateWeekPlan({
      weekNumber: weekNum,
      startDate: format(currentWeekStart, "yyyy-MM-dd"),
      phase,
      totalDistanceKm: weekDistance,
      paceZones,
      preferredTrainingDays,
    });

    weeks.push(weekPlan);
    currentWeekStart = addDays(currentWeekStart, 7);
  }

  return {
    id: `plan_${Date.now()}`,
    marathonDate,
    targetTimeSeconds,
    weeks,
    paceZones,
    currentWeek: 1,
    createdAt: new Date().toISOString(),
    lastAdjustedAt: new Date().toISOString(),
  };
}

function calculatePhases(totalWeeks: number): { base: number; build: number; peak: number; taper: number } {
  const taper = 2;
  const peak = Math.floor(totalWeeks * 0.2);
  const build = Math.floor(totalWeeks * 0.35);
  const base = totalWeeks - taper - peak - build;

  return { base, build, peak, taper };
}

function getPhaseForWeek(
  weekNum: number,
  phases: { base: number; build: number; peak: number; taper: number }
): TrainingPhase {
  if (weekNum <= phases.base) return "base";
  if (weekNum <= phases.base + phases.build) return "build";
  if (weekNum <= phases.base + phases.build + phases.peak) return "peak";
  return "taper";
}

function calculateWeekDistance(
  weekNum: number,
  totalWeeks: number,
  baseDistance: number,
  phase: TrainingPhase
): number {
  const peakDistance = baseDistance * 2;
  const progress = weekNum / (totalWeeks - 2);

  switch (phase) {
    case "base":
      return baseDistance + (peakDistance - baseDistance) * 0.3 * progress;
    case "build":
      return baseDistance + (peakDistance - baseDistance) * 0.7 * progress;
    case "peak":
      return peakDistance;
    case "taper":
      const taperWeek = weekNum - (totalWeeks - 2);
      return peakDistance * (taperWeek === 1 ? 0.6 : 0.4);
    default:
      return baseDistance;
  }
}

interface GenerateWeekOptions {
  weekNumber: number;
  startDate: string;
  phase: TrainingPhase;
  totalDistanceKm: number;
  paceZones: PaceZones;
  preferredTrainingDays: number[];
}

function generateWeekPlan(options: GenerateWeekOptions): WeekPlan {
  const { weekNumber, startDate, phase, totalDistanceKm, paceZones, preferredTrainingDays } = options;

  const workouts: PlannedWorkout[] = [];
  const startDateObj = new Date(startDate);

  // Distribute workouts based on phase
  const workoutDist = getWorkoutDistribution(phase, totalDistanceKm);

  // Assign workouts to preferred days
  const runDays = preferredTrainingDays.filter(d => d !== 0); // Exclude Sunday for long run

  // Long run on Sunday (or last preferred day)
  workouts.push(
    createWorkout({
      date: format(addDays(startDateObj, 6), "yyyy-MM-dd"),
      type: "long",
      distanceKm: workoutDist.longRun,
      paceZones,
      weekNumber,
    })
  );

  // Tempo or interval mid-week
  if (phase !== "base" && runDays.length >= 2) {
    const tempoDay = runDays[Math.floor(runDays.length / 2)] - 1;
    workouts.push(
      createWorkout({
        date: format(addDays(startDateObj, tempoDay), "yyyy-MM-dd"),
        type: phase === "taper" ? "easy" : "tempo",
        distanceKm: workoutDist.quality,
        paceZones,
        weekNumber,
      })
    );
  }

  // Easy runs
  const usedDays = workouts.map(w => new Date(w.date).getDay());
  const easyDays = runDays.filter(d => !usedDays.includes(d)).slice(0, 3);
  const easyDistance = workoutDist.easy / easyDays.length;

  easyDays.forEach(day => {
    workouts.push(
      createWorkout({
        date: format(addDays(startDateObj, day - 1), "yyyy-MM-dd"),
        type: "easy",
        distanceKm: easyDistance,
        paceZones,
        weekNumber,
      })
    );
  });

  // Add strength sessions
  workouts.push(
    createStrengthWorkout(format(addDays(startDateObj, 1), "yyyy-MM-dd"), "lower"),
    createStrengthWorkout(format(addDays(startDateObj, 4), "yyyy-MM-dd"), "core")
  );

  // Fill rest days
  for (let i = 0; i < 7; i++) {
    const dayDate = format(addDays(startDateObj, i), "yyyy-MM-dd");
    if (!workouts.find(w => w.date === dayDate)) {
      workouts.push(createRestDay(dayDate, weekNumber));
    }
  }

  return {
    weekNumber,
    startDate,
    phase,
    totalDistanceKm,
    workouts: workouts.sort((a, b) => a.date.localeCompare(b.date)),
  };
}

function getWorkoutDistribution(phase: TrainingPhase, totalKm: number) {
  switch (phase) {
    case "base":
      return { longRun: totalKm * 0.35, quality: 0, easy: totalKm * 0.65 };
    case "build":
      return { longRun: totalKm * 0.35, quality: totalKm * 0.2, easy: totalKm * 0.45 };
    case "peak":
      return { longRun: totalKm * 0.35, quality: totalKm * 0.25, easy: totalKm * 0.4 };
    case "taper":
      return { longRun: totalKm * 0.3, quality: totalKm * 0.15, easy: totalKm * 0.55 };
  }
}

interface CreateWorkoutOptions {
  date: string;
  type: "easy" | "long" | "tempo" | "interval";
  distanceKm: number;
  paceZones: PaceZones;
  weekNumber: number;
}

function createWorkout(options: CreateWorkoutOptions): PlannedWorkout {
  const { date, type, distanceKm, paceZones, weekNumber } = options;

  const segments = generateSegments(type, distanceKm, paceZones);
  const totalDuration = segments.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);

  const titles: Record<string, string> = {
    easy: "Easy Run",
    long: "Long Run",
    tempo: "Tempo Run",
    interval: "Interval Session",
  };

  return {
    id: `workout_${date}_${type}_${Date.now()}`,
    date,
    type,
    title: titles[type],
    description: `Week ${weekNumber} - ${titles[type]}`,
    segments,
    totalDistanceKm: Math.round(distanceKm * 10) / 10,
    totalDurationMinutes: Math.round(totalDuration),
    status: "planned",
  };
}

function generateSegments(
  type: "easy" | "long" | "tempo" | "interval",
  distanceKm: number,
  paceZones: PaceZones
): WorkoutSegment[] {
  switch (type) {
    case "easy":
    case "long":
      return [
        {
          id: `seg_${Date.now()}_1`,
          description: type === "long" ? "Long run at easy pace" : "Easy run",
          distanceKm,
          targetPaceSecondsPerKm: paceZones.easy,
          type: "main",
          durationMinutes: (distanceKm * paceZones.easy) / 60,
        },
      ];

    case "tempo":
      const warmup = 2;
      const cooldown = 1;
      const tempoKm = distanceKm - warmup - cooldown;
      return [
        {
          id: `seg_${Date.now()}_1`,
          description: "Warm-up",
          distanceKm: warmup,
          targetPaceSecondsPerKm: paceZones.easy,
          type: "warmup",
          durationMinutes: (warmup * paceZones.easy) / 60,
        },
        {
          id: `seg_${Date.now()}_2`,
          description: "Tempo",
          distanceKm: tempoKm,
          targetPaceSecondsPerKm: paceZones.tempo,
          type: "main",
          durationMinutes: (tempoKm * paceZones.tempo) / 60,
        },
        {
          id: `seg_${Date.now()}_3`,
          description: "Cool-down",
          distanceKm: cooldown,
          targetPaceSecondsPerKm: paceZones.recovery,
          type: "cooldown",
          durationMinutes: (cooldown * paceZones.recovery) / 60,
        },
      ];

    case "interval":
      const reps = Math.floor(distanceKm / 1.5);
      return [
        {
          id: `seg_${Date.now()}_1`,
          description: "Warm-up",
          distanceKm: 2,
          targetPaceSecondsPerKm: paceZones.easy,
          type: "warmup",
          durationMinutes: (2 * paceZones.easy) / 60,
        },
        {
          id: `seg_${Date.now()}_2`,
          description: `${reps}x800m with 400m recovery`,
          distanceKm: reps * 1.2,
          targetPaceSecondsPerKm: paceZones.interval,
          type: "interval",
          durationMinutes: (reps * 0.8 * paceZones.interval + reps * 0.4 * paceZones.recovery) / 60,
        },
        {
          id: `seg_${Date.now()}_3`,
          description: "Cool-down",
          distanceKm: 1,
          targetPaceSecondsPerKm: paceZones.recovery,
          type: "cooldown",
          durationMinutes: (1 * paceZones.recovery) / 60,
        },
      ];
  }
}

function createStrengthWorkout(date: string, focus: "lower" | "core"): PlannedWorkout {
  return {
    id: `strength_${date}_${focus}_${Date.now()}`,
    date,
    type: "strength",
    title: focus === "lower" ? "Lower Body Strength" : "Core Strength",
    description: `30-minute ${focus} focused strength session`,
    segments: [],
    totalDistanceKm: 0,
    totalDurationMinutes: 30,
    status: "planned",
  };
}

function createRestDay(date: string, weekNumber: number): PlannedWorkout {
  return {
    id: `rest_${date}_${Date.now()}`,
    date,
    type: "rest",
    title: "Rest Day",
    description: "Recovery and rest",
    segments: [],
    totalDistanceKm: 0,
    totalDurationMinutes: 0,
    status: "planned",
  };
}
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: add training plan generation algorithm"
```

---

## Phase 6: Navigation Setup

### Task 6.1: Create Navigation Structure

**Files:**
- Create: `src/navigation/index.tsx`
- Create: `src/navigation/TabNavigator.tsx`
- Create: `src/navigation/types.ts`

**Step 1: Create navigation types**

```typescript
// src/navigation/types.ts
import { NavigatorScreenParams } from "@react-navigation/native";

export type RootStackParamList = {
  Onboarding: undefined;
  MainTabs: NavigatorScreenParams<TabParamList>;
  WorkoutDetail: { workoutId: string; date: string };
  Assistant: undefined;
};

export type TabParamList = {
  Home: undefined;
  Dashboard: undefined;
  Settings: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
```

**Step 2: Create tab navigator**

```typescript
// src/navigation/TabNavigator.tsx
import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { View, Text } from "react-native";
import { TabParamList } from "./types";
import HomeScreen from "../screens/home/HomeScreen";
import DashboardScreen from "../screens/dashboard/DashboardScreen";
import SettingsScreen from "../screens/settings/SettingsScreen";

const Tab = createBottomTabNavigator<TabParamList>();

function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  const icons: Record<string, string> = {
    Home: "📅",
    Dashboard: "📊",
    Settings: "⚙️",
  };

  return (
    <Text style={{ fontSize: 24, opacity: focused ? 1 : 0.5 }}>
      {icons[name]}
    </Text>
  );
}

export default function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused }) => (
          <TabIcon name={route.name} focused={focused} />
        ),
        tabBarActiveTintColor: "#FF6B35",
        tabBarInactiveTintColor: "#6B7280",
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopWidth: 1,
          borderTopColor: "#E5E7EB",
          paddingTop: 8,
          paddingBottom: 8,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "600",
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}
```

**Step 3: Create root navigator**

```typescript
// src/navigation/index.tsx
import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { RootStackParamList } from "./types";
import { useUserStore } from "../stores/userStore";
import TabNavigator from "./TabNavigator";
import OnboardingScreen from "../screens/onboarding/OnboardingScreen";
import WorkoutDetailScreen from "../screens/workout/WorkoutDetailScreen";
import AssistantScreen from "../screens/assistant/AssistantScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function Navigation() {
  const { profile, isLoading } = useUserStore();

  if (isLoading) {
    return null; // Or loading screen
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
        }}
      >
        {!profile?.onboardingCompleted ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={TabNavigator} />
            <Stack.Screen
              name="WorkoutDetail"
              component={WorkoutDetailScreen}
              options={{
                headerShown: true,
                headerTitle: "Workout",
                headerBackTitle: "Back",
              }}
            />
            <Stack.Screen
              name="Assistant"
              component={AssistantScreen}
              options={{
                presentation: "modal",
                headerShown: true,
                headerTitle: "AI Assistant",
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
```

**Step 4: Commit**

```bash
git add .
git commit -m "feat: add navigation structure"
```

---

## Phase 7: Placeholder Screens

### Task 7.1: Create Placeholder Screens

**Files:**
- Create: `src/screens/home/HomeScreen.tsx`
- Create: `src/screens/dashboard/DashboardScreen.tsx`
- Create: `src/screens/settings/SettingsScreen.tsx`
- Create: `src/screens/onboarding/OnboardingScreen.tsx`
- Create: `src/screens/workout/WorkoutDetailScreen.tsx`
- Create: `src/screens/assistant/AssistantScreen.tsx`

**Step 1: Create HomeScreen placeholder**

```typescript
// src/screens/home/HomeScreen.tsx
import React from "react";
import { View, Text, SafeAreaView } from "react-native";

export default function HomeScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 items-center justify-center p-4">
        <Text className="text-2xl font-bold text-text">Weekly Plan</Text>
        <Text className="text-textSecondary mt-2">Coming soon...</Text>
      </View>
    </SafeAreaView>
  );
}
```

**Step 2: Create DashboardScreen placeholder**

```typescript
// src/screens/dashboard/DashboardScreen.tsx
import React from "react";
import { View, Text, SafeAreaView } from "react-native";

export default function DashboardScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 items-center justify-center p-4">
        <Text className="text-2xl font-bold text-text">Dashboard</Text>
        <Text className="text-textSecondary mt-2">Coming soon...</Text>
      </View>
    </SafeAreaView>
  );
}
```

**Step 3: Create SettingsScreen placeholder**

```typescript
// src/screens/settings/SettingsScreen.tsx
import React from "react";
import { View, Text, SafeAreaView } from "react-native";

export default function SettingsScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 items-center justify-center p-4">
        <Text className="text-2xl font-bold text-text">Settings</Text>
        <Text className="text-textSecondary mt-2">Coming soon...</Text>
      </View>
    </SafeAreaView>
  );
}
```

**Step 4: Create OnboardingScreen placeholder**

```typescript
// src/screens/onboarding/OnboardingScreen.tsx
import React from "react";
import { View, Text, SafeAreaView, TouchableOpacity } from "react-native";
import { useUserStore } from "../../stores/userStore";

export default function OnboardingScreen() {
  const { saveProfile } = useUserStore();

  const handleComplete = async () => {
    await saveProfile({
      marathonDate: "2025-06-01",
      targetTimeSeconds: 4 * 3600, // 4 hours
      preferredTrainingDays: [1, 2, 3, 4, 5, 6],
      onboardingCompleted: true,
    });
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 items-center justify-center p-4">
        <Text className="text-2xl font-bold text-text">Welcome to Runner</Text>
        <Text className="text-textSecondary mt-2 text-center">
          Your personalized marathon training app
        </Text>
        <TouchableOpacity
          onPress={handleComplete}
          className="mt-8 bg-primary px-8 py-4 rounded-xl"
        >
          <Text className="text-white font-semibold text-lg">Get Started</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
```

**Step 5: Create WorkoutDetailScreen placeholder**

```typescript
// src/screens/workout/WorkoutDetailScreen.tsx
import React from "react";
import { View, Text, SafeAreaView } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<RootStackParamList, "WorkoutDetail">;

export default function WorkoutDetailScreen({ route }: Props) {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 items-center justify-center p-4">
        <Text className="text-2xl font-bold text-text">Workout Detail</Text>
        <Text className="text-textSecondary mt-2">
          Workout ID: {route.params.workoutId}
        </Text>
      </View>
    </SafeAreaView>
  );
}
```

**Step 6: Create AssistantScreen placeholder**

```typescript
// src/screens/assistant/AssistantScreen.tsx
import React from "react";
import { View, Text, SafeAreaView } from "react-native";

export default function AssistantScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 items-center justify-center p-4">
        <Text className="text-2xl font-bold text-text">AI Assistant</Text>
        <Text className="text-textSecondary mt-2">Coming soon...</Text>
      </View>
    </SafeAreaView>
  );
}
```

**Step 7: Commit**

```bash
git add .
git commit -m "feat: add placeholder screens"
```

---

## Phase 8: App Entry Point

### Task 8.1: Update App.tsx

**Files:**
- Modify: `App.tsx`

**Step 1: Update App.tsx**

```typescript
// App.tsx
import "./global.css";
import React, { useEffect, useState } from "react";
import { View, Text } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Navigation from "./src/navigation";
import { initDatabase } from "./src/services/database";
import { useUserStore } from "./src/stores/userStore";

function AppContent() {
  const [dbReady, setDbReady] = useState(false);
  const loadProfile = useUserStore((state) => state.loadProfile);

  useEffect(() => {
    async function init() {
      await initDatabase();
      await loadProfile();
      setDbReady(true);
    }
    init();
  }, []);

  if (!dbReady) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <Text className="text-text">Loading...</Text>
      </View>
    );
  }

  return <Navigation />;
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppContent />
    </GestureHandlerRootView>
  );
}
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: configure app entry point with database init"
```

---

## Phase 9: Run and Test Basic App

### Task 9.1: Test App Runs

**Step 1: Start Expo**

```bash
cd "/Users/feifeimac/Vibe Coding/runner"
npx expo start
```

**Step 2: Test on iOS Simulator**

Press `i` to open iOS simulator. Verify:
- App loads without errors
- Onboarding screen shows
- "Get Started" button works
- Navigates to main tabs

**Step 3: Commit if working**

```bash
git add .
git commit -m "chore: verify app runs on simulator"
```

---

## Remaining Phases (Summary)

### Phase 10: Onboarding Flow
- Marathon date picker
- Target time input
- Training days selection
- HealthKit permission request

### Phase 11: Weekly Calendar View
- Week header with navigation
- Day cards with workout info
- Drag and drop support
- Today highlight

### Phase 12: Workout Detail Screen
- Segment breakdown with paces
- Edit/skip functionality
- Completion status

### Phase 13: HealthKit Integration
- Request permissions
- Sync completed workouts
- Auto-match with planned

### Phase 14: Smart Adjustment
- Compare actual vs planned
- Pattern detection
- Auto-adjust future workouts

### Phase 15: Progress Dashboard
- Predicted finish time
- Weekly mileage chart
- Training load gauge
- Fitness trend

### Phase 16: Strength Training
- Exercise library
- Workout player
- Rep/set tracking

### Phase 17: AI Assistant (Gemini)
- Chat interface
- Context injection
- Workout generation
- Plan modifications

### Phase 18: Settings
- Edit profile
- API key management
- Export data

---

**Next:** Continue with Phase 10-18 implementation details in follow-up plan documents.
