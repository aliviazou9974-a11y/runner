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
