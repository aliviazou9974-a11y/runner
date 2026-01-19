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
  runsPerWeek: number;
}

export function generateTrainingPlan(options: GeneratePlanOptions): TrainingPlan {
  const { marathonDate, targetTimeSeconds, currentWeeklyDistanceKm, preferredTrainingDays, runsPerWeek } = options;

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
      runsPerWeek,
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
  runsPerWeek: number;
}

/**
 * Convert day of week (0=Sun, 1=Mon, etc.) to offset from Monday start.
 * Monday = 0, Tuesday = 1, ..., Sunday = 6
 */
function dayToOffset(dayOfWeek: number): number {
  return dayOfWeek === 0 ? 6 : dayOfWeek - 1;
}

/**
 * Generate a week of workouts based on training phase and user preferences.
 * IMPORTANT: Max 1 running workout per day. Strength can co-exist with runs.
 *
 * Workout distribution by phase:
 * - Base: 1 long run + easy runs (building aerobic base)
 * - Build: 1 long run + 1 tempo + 1 interval (if 4+ runs) + easy runs
 * - Peak: 1 long run + 1 tempo + 1 interval + easy runs (highest intensity)
 * - Taper: 1 long run (shorter) + 1 tempo (shorter) + easy runs (reduced volume)
 */
function generateWeekPlan(options: GenerateWeekOptions): WeekPlan {
  const { weekNumber, startDate, phase, totalDistanceKm, paceZones, preferredTrainingDays, runsPerWeek } = options;

  const workouts: PlannedWorkout[] = [];
  const startDateObj = new Date(startDate);

  // Sort preferred days (Day 0 = Sunday, 1 = Monday, etc.)
  const sortedDays = [...preferredTrainingDays].sort((a, b) => a - b);

  // CRITICAL: Cap runs per week to available training days to ensure max 1 run per day
  const effectiveRunsPerWeek = Math.min(runsPerWeek, sortedDays.length);

  // Get workout distribution for this phase
  const workoutTypes = getWorkoutTypesForPhase(phase, effectiveRunsPerWeek);
  const distances = getDistanceDistribution(phase, totalDistanceKm, workoutTypes);

  // Track which days have running workouts assigned (by day of week index)
  const daysWithRuns = new Set<number>();

  // Helper to get date string for a day of week
  const getDateForDay = (dayOfWeek: number): string => {
    return format(addDays(startDateObj, dayToOffset(dayOfWeek)), "yyyy-MM-dd");
  };

  // 1. Schedule long run on Sunday (day 0) or last preferred day
  const longRunDay = sortedDays.includes(0) ? 0 : sortedDays[sortedDays.length - 1];

  if (workoutTypes.includes("long")) {
    workouts.push(
      createWorkout({
        date: getDateForDay(longRunDay),
        type: "long",
        distanceKm: distances.long,
        paceZones,
        weekNumber,
      })
    );
    daysWithRuns.add(longRunDay);
  }

  // 2. Schedule tempo run (mid-week, different day from long run)
  if (workoutTypes.includes("tempo")) {
    const availableDays = sortedDays.filter((d) => !daysWithRuns.has(d));
    const tempoDay = findBestQualityDay(availableDays, [], "early");
    if (tempoDay !== null) {
      workouts.push(
        createWorkout({
          date: getDateForDay(tempoDay),
          type: "tempo",
          distanceKm: distances.tempo,
          paceZones,
          weekNumber,
        })
      );
      daysWithRuns.add(tempoDay);
    }
  }

  // 3. Schedule interval session (different day from tempo and long)
  if (workoutTypes.includes("interval")) {
    const availableDays = sortedDays.filter((d) => !daysWithRuns.has(d));
    const intervalDay = findBestQualityDay(availableDays, [], "late");
    if (intervalDay !== null) {
      workouts.push(
        createWorkout({
          date: getDateForDay(intervalDay),
          type: "interval",
          distanceKm: distances.interval,
          paceZones,
          weekNumber,
        })
      );
      daysWithRuns.add(intervalDay);
    }
  }

  // 4. Fill remaining run slots with easy runs (one per day)
  const easyRunsNeeded = workoutTypes.filter((t) => t === "easy").length;
  const remainingDays = sortedDays.filter((d) => !daysWithRuns.has(d));
  const easyDays = remainingDays.slice(0, easyRunsNeeded);
  const easyDistancePerRun = easyDays.length > 0 ? distances.easy / easyDays.length : 0;

  easyDays.forEach((day) => {
    workouts.push(
      createWorkout({
        date: getDateForDay(day),
        type: "easy",
        distanceKm: easyDistancePerRun,
        paceZones,
        weekNumber,
      })
    );
    daysWithRuns.add(day);
  });

  // 5. Add strength sessions on easy run days (strength can co-exist with running)
  const easyRunDays = easyDays.slice(0, 2);
  if (easyRunDays.length >= 2) {
    workouts.push(createStrengthWorkout(getDateForDay(easyRunDays[0]), "lower"));
    workouts.push(createStrengthWorkout(getDateForDay(easyRunDays[1]), "core"));
  } else if (easyRunDays.length === 1) {
    workouts.push(createStrengthWorkout(getDateForDay(easyRunDays[0]), "lower"));
    // Put core on a rest day if available
    const restDays = sortedDays.filter((d) => !daysWithRuns.has(d));
    if (restDays.length > 0) {
      workouts.push(createStrengthWorkout(getDateForDay(restDays[0]), "core"));
    }
  } else if (sortedDays.length >= 2) {
    // No easy runs, put strength on first two preferred days that have runs
    const runDays = Array.from(daysWithRuns);
    if (runDays.length >= 2) {
      workouts.push(createStrengthWorkout(getDateForDay(runDays[0]), "lower"));
      workouts.push(createStrengthWorkout(getDateForDay(runDays[1]), "core"));
    } else if (runDays.length === 1) {
      workouts.push(createStrengthWorkout(getDateForDay(runDays[0]), "lower"));
    }
  }

  // 6. Fill remaining days as rest days
  for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++) {
    if (!daysWithRuns.has(dayOfWeek)) {
      workouts.push(createRestDay(getDateForDay(dayOfWeek), weekNumber));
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

/**
 * Determine workout types based on training phase and runs per week.
 */
function getWorkoutTypesForPhase(phase: TrainingPhase, runsPerWeek: number): ("long" | "tempo" | "interval" | "easy")[] {
  const types: ("long" | "tempo" | "interval" | "easy")[] = [];

  // Always have a long run
  types.push("long");

  switch (phase) {
    case "base":
      // Base phase: primarily easy running with one tempo to introduce speedwork
      if (runsPerWeek >= 4) {
        types.push("tempo"); // Introduce tempo early for experienced runners
      }
      break;

    case "build":
      // Build phase: add quality workouts
      types.push("tempo");
      if (runsPerWeek >= 4) {
        types.push("interval");
      }
      break;

    case "peak":
      // Peak phase: maximum quality, both tempo and intervals
      types.push("tempo");
      types.push("interval");
      break;

    case "taper":
      // Taper: reduced volume, maintain some intensity
      types.push("tempo");
      break;
  }

  // Fill remaining runs with easy
  const qualityRuns = types.length;
  const easyRunsNeeded = Math.max(0, runsPerWeek - qualityRuns);
  for (let i = 0; i < easyRunsNeeded; i++) {
    types.push("easy");
  }

  return types;
}

/**
 * Calculate distance distribution across workout types.
 */
function getDistanceDistribution(
  phase: TrainingPhase,
  totalKm: number,
  workoutTypes: ("long" | "tempo" | "interval" | "easy")[]
): { long: number; tempo: number; interval: number; easy: number } {
  const hasLong = workoutTypes.includes("long");
  const hasTempo = workoutTypes.includes("tempo");
  const hasInterval = workoutTypes.includes("interval");
  const easyCount = workoutTypes.filter((t) => t === "easy").length;

  // Distribution percentages based on phase
  let longPct: number, tempoPct: number, intervalPct: number;

  switch (phase) {
    case "base":
      longPct = 0.35;
      tempoPct = hasTempo ? 0.15 : 0;
      intervalPct = 0;
      break;
    case "build":
      longPct = 0.30;
      tempoPct = 0.18;
      intervalPct = hasInterval ? 0.12 : 0;
      break;
    case "peak":
      longPct = 0.30;
      tempoPct = 0.18;
      intervalPct = 0.12;
      break;
    case "taper":
      longPct = 0.25;
      tempoPct = 0.15;
      intervalPct = 0;
      break;
    default:
      longPct = 0.30;
      tempoPct = 0.15;
      intervalPct = 0.10;
  }

  const easyPct = 1 - (hasLong ? longPct : 0) - (hasTempo ? tempoPct : 0) - (hasInterval ? intervalPct : 0);

  return {
    long: hasLong ? totalKm * longPct : 0,
    tempo: hasTempo ? totalKm * tempoPct : 0,
    interval: hasInterval ? totalKm * intervalPct : 0,
    easy: easyCount > 0 ? totalKm * easyPct : 0,
  };
}

/**
 * Find the best day for a quality workout from available days.
 * preference: "early" for earlier in week, "late" for later in week
 */
function findBestQualityDay(
  availableDays: number[],
  _usedDays: number[], // kept for API compatibility
  preference: "early" | "late"
): number | null {
  // Filter out Sunday (0, typically reserved for long run)
  const candidates = availableDays.filter((d) => d !== 0);

  if (candidates.length === 0) {
    // If no non-Sunday days, use any available day
    return availableDays.length > 0 ? availableDays[0] : null;
  }

  // Prefer mid-week days (Tue=2, Wed=3, Thu=4) for quality workouts
  const midWeekDays = candidates.filter((d) => d >= 2 && d <= 4);

  if (midWeekDays.length > 0) {
    return preference === "early" ? midWeekDays[0] : midWeekDays[midWeekDays.length - 1];
  }

  // Fall back to any available day
  return preference === "early" ? candidates[0] : candidates[candidates.length - 1];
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

  const descriptions: Record<string, string> = {
    easy: "Comfortable aerobic pace, should be able to hold conversation",
    long: "Building endurance at easy pace with the last few km at marathon pace",
    tempo: "Comfortably hard effort at lactate threshold pace",
    interval: "High intensity intervals to build VO2max",
  };

  return {
    id: `workout_${date}_${type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    date,
    type,
    title: titles[type],
    description: `Week ${weekNumber} - ${descriptions[type]}`,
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
  const timestamp = Date.now();

  switch (type) {
    case "easy":
      return [
        {
          id: `seg_${timestamp}_1`,
          description: "Easy run at conversational pace",
          distanceKm,
          targetPaceSecondsPerKm: paceZones.easy,
          type: "main",
          durationMinutes: (distanceKm * paceZones.easy) / 60,
        },
      ];

    case "long":
      // Long run with marathon pace finish
      const warmupLong = Math.min(2, distanceKm * 0.1);
      const mainLong = distanceKm * 0.7;
      const mpFinish = distanceKm - warmupLong - mainLong;
      return [
        {
          id: `seg_${timestamp}_1`,
          description: "Easy warm-up",
          distanceKm: warmupLong,
          targetPaceSecondsPerKm: paceZones.easy + 15,
          type: "warmup",
          durationMinutes: (warmupLong * (paceZones.easy + 15)) / 60,
        },
        {
          id: `seg_${timestamp}_2`,
          description: "Long run at easy pace",
          distanceKm: mainLong,
          targetPaceSecondsPerKm: paceZones.easy,
          type: "main",
          durationMinutes: (mainLong * paceZones.easy) / 60,
        },
        {
          id: `seg_${timestamp}_3`,
          description: "Finish at marathon pace",
          distanceKm: mpFinish,
          targetPaceSecondsPerKm: paceZones.marathon,
          type: "main",
          durationMinutes: (mpFinish * paceZones.marathon) / 60,
        },
      ];

    case "tempo":
      const warmupTempo = Math.min(2, distanceKm * 0.2);
      const cooldownTempo = Math.min(1.5, distanceKm * 0.15);
      const tempoKm = Math.max(distanceKm - warmupTempo - cooldownTempo, 3);
      return [
        {
          id: `seg_${timestamp}_1`,
          description: "Warm-up jog",
          distanceKm: warmupTempo,
          targetPaceSecondsPerKm: paceZones.easy,
          type: "warmup",
          durationMinutes: (warmupTempo * paceZones.easy) / 60,
        },
        {
          id: `seg_${timestamp}_2`,
          description: "Tempo at threshold pace",
          distanceKm: tempoKm,
          targetPaceSecondsPerKm: paceZones.tempo,
          type: "main",
          durationMinutes: (tempoKm * paceZones.tempo) / 60,
        },
        {
          id: `seg_${timestamp}_3`,
          description: "Cool-down jog",
          distanceKm: cooldownTempo,
          targetPaceSecondsPerKm: paceZones.recovery,
          type: "cooldown",
          durationMinutes: (cooldownTempo * paceZones.recovery) / 60,
        },
      ];

    case "interval":
      // Classic 800m or 1000m intervals
      const warmupInterval = 2;
      const cooldownInterval = 1.5;
      const intervalDistance = Math.max(distanceKm - warmupInterval - cooldownInterval, 3);
      const repDistance = 0.8; // 800m intervals
      const recoveryDistance = 0.4; // 400m recovery jog
      const reps = Math.max(Math.floor(intervalDistance / (repDistance + recoveryDistance)), 4);

      return [
        {
          id: `seg_${timestamp}_1`,
          description: "Warm-up with dynamic stretches",
          distanceKm: warmupInterval,
          targetPaceSecondsPerKm: paceZones.easy,
          type: "warmup",
          durationMinutes: (warmupInterval * paceZones.easy) / 60,
        },
        {
          id: `seg_${timestamp}_2`,
          description: `${reps}x800m at interval pace with 400m recovery jog`,
          distanceKm: reps * (repDistance + recoveryDistance),
          targetPaceSecondsPerKm: paceZones.interval,
          type: "interval",
          durationMinutes:
            (reps * repDistance * paceZones.interval + reps * recoveryDistance * paceZones.recovery) / 60,
        },
        {
          id: `seg_${timestamp}_3`,
          description: "Cool-down jog",
          distanceKm: cooldownInterval,
          targetPaceSecondsPerKm: paceZones.recovery,
          type: "cooldown",
          durationMinutes: (cooldownInterval * paceZones.recovery) / 60,
        },
      ];
  }
}

function createStrengthWorkout(date: string, focus: "lower" | "core"): PlannedWorkout {
  return {
    id: `strength_${date}_${focus}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    date,
    type: "strength",
    title: focus === "lower" ? "Lower Body Strength" : "Core Strength",
    description:
      focus === "lower"
        ? "Squats, lunges, and glute exercises to build running-specific strength"
        : "Core stability exercises to improve running form and prevent injury",
    segments: [],
    totalDistanceKm: 0,
    totalDurationMinutes: 30,
    status: "planned",
  };
}

function createRestDay(date: string, weekNumber: number): PlannedWorkout {
  return {
    id: `rest_${date}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    date,
    type: "rest",
    title: "Rest Day",
    description: "Complete rest or light stretching/yoga for recovery",
    segments: [],
    totalDistanceKm: 0,
    totalDurationMinutes: 0,
    status: "planned",
  };
}
