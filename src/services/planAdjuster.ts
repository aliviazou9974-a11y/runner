// src/services/planAdjuster.ts
import {
  TrainingPlan,
  PlannedWorkout,
  CompletedWorkout,
  WeekPlan,
  PaceZones,
} from "../types";

// Maximum adjustment per week (10%)
const MAX_ADJUSTMENT_PERCENT = 0.10;

// Thresholds for pattern detection
const PACE_FASTER_THRESHOLD = 0.05; // 5% faster than target
const PACE_SLOWER_THRESHOLD = 0.10; // 10% slower than target
const MISSED_WORKOUT_THRESHOLD = 0.30; // 30% missed workouts triggers concern
const HIGH_HR_THRESHOLD = 0.90; // 90% of max HR average indicates overtraining

export type PerformanceTrend = "exceeding" | "meeting" | "struggling";
export type TrainingPattern = "overtraining" | "undertraining" | "consistent" | "irregular";

export interface PerformanceAnalysis {
  trend: PerformanceTrend;
  avgPaceDifferencePercent: number;
  completionRate: number;
  avgHeartRateZone: number | null;
  totalCompletedDistance: number;
  totalPlannedDistance: number;
  workoutsAnalyzed: number;
}

export interface PatternAnalysis {
  pattern: TrainingPattern;
  confidence: number;
  details: string[];
  weeklyTrends: WeeklyTrend[];
  heartRateConcern: boolean;
  recoveryNeeded: boolean;
}

interface WeeklyTrend {
  weekNumber: number;
  completionRate: number;
  avgPaceVariance: number;
  avgHeartRate: number | null;
}

export interface Adjustment {
  type: "pace" | "volume" | "recovery" | "intensity";
  target: "increase" | "decrease" | "maintain";
  percentChange: number;
  reason: string;
  affectedWorkoutTypes: string[];
}

export interface AdjustmentPlan {
  adjustments: Adjustment[];
  summary: string;
  urgency: "low" | "medium" | "high";
  recommendedDate: string;
}

/**
 * Compare actual workout performance against planned workouts
 */
export function analyzePerformance(
  completedWorkouts: CompletedWorkout[],
  plannedWorkouts: PlannedWorkout[]
): PerformanceAnalysis {
  // Filter to workouts that can be compared (same date range)
  const plannedDates = new Set(plannedWorkouts.map((w) => w.date));
  const relevantCompleted = completedWorkouts.filter((c) =>
    plannedDates.has(c.date)
  );

  // Match completed workouts to their planned counterparts
  let totalPaceDifference = 0;
  let paceComparisons = 0;
  let totalHeartRate = 0;
  let heartRateCount = 0;
  let totalCompletedDistance = 0;
  let totalPlannedDistance = 0;

  // Calculate planned distance for running workouts only
  const runningPlanned = plannedWorkouts.filter(
    (w) => w.type !== "rest" && w.type !== "strength" && w.type !== "cross"
  );
  totalPlannedDistance = runningPlanned.reduce(
    (sum, w) => sum + w.totalDistanceKm,
    0
  );

  // Analyze each completed workout
  for (const completed of relevantCompleted) {
    totalCompletedDistance += completed.distanceKm;

    // Find matched planned workout
    const matchedPlanned = completed.linkedPlannedWorkoutId
      ? plannedWorkouts.find((p) => p.id === completed.linkedPlannedWorkoutId)
      : plannedWorkouts.find(
          (p) =>
            p.date === completed.date &&
            p.type !== "rest" &&
            p.type !== "strength"
        );

    if (matchedPlanned && matchedPlanned.segments.length > 0) {
      // Calculate target pace from segments
      const targetPace = matchedPlanned.segments[0].targetPaceSecondsPerKm;
      if (targetPace) {
        const paceDiff =
          (targetPace - completed.averagePaceSecondsPerKm) / targetPace;
        totalPaceDifference += paceDiff;
        paceComparisons++;
      }
    }

    // Collect heart rate data
    if (completed.heartRate) {
      totalHeartRate += completed.heartRate.average;
      heartRateCount++;
    }
  }

  const avgPaceDifferencePercent =
    paceComparisons > 0 ? totalPaceDifference / paceComparisons : 0;

  const completionRate =
    totalPlannedDistance > 0
      ? totalCompletedDistance / totalPlannedDistance
      : 0;

  const avgHeartRate =
    heartRateCount > 0 ? totalHeartRate / heartRateCount : null;

  // Determine trend based on pace difference
  let trend: PerformanceTrend;
  if (avgPaceDifferencePercent > PACE_FASTER_THRESHOLD) {
    trend = "exceeding";
  } else if (avgPaceDifferencePercent < -PACE_SLOWER_THRESHOLD) {
    trend = "struggling";
  } else {
    trend = "meeting";
  }

  return {
    trend,
    avgPaceDifferencePercent,
    completionRate,
    avgHeartRateZone: avgHeartRate,
    totalCompletedDistance,
    totalPlannedDistance,
    workoutsAnalyzed: relevantCompleted.length,
  };
}

/**
 * Detect training patterns over time
 */
export function detectPatterns(workouts: CompletedWorkout[]): PatternAnalysis {
  if (workouts.length < 3) {
    return {
      pattern: "consistent",
      confidence: 0.3,
      details: ["Insufficient data for pattern detection"],
      weeklyTrends: [],
      heartRateConcern: false,
      recoveryNeeded: false,
    };
  }

  // Group workouts by week
  const weeklyGroups = groupWorkoutsByWeek(workouts);
  const weeklyTrends: WeeklyTrend[] = [];
  const details: string[] = [];

  let consecutiveHighHR = 0;
  let consecutiveLowVolume = 0;
  let consecutiveHighVolume = 0;
  let totalVariance = 0;

  const sortedWeeks = Object.keys(weeklyGroups).sort();

  for (let i = 0; i < sortedWeeks.length; i++) {
    const weekKey = sortedWeeks[i];
    const weekWorkouts = weeklyGroups[weekKey];
    const weekNumber = i + 1;

    // Calculate weekly metrics
    const weekDistance = weekWorkouts.reduce((sum, w) => sum + w.distanceKm, 0);
    const avgPace =
      weekWorkouts.reduce((sum, w) => sum + w.averagePaceSecondsPerKm, 0) /
      weekWorkouts.length;
    const avgHeartRate = calculateAvgHeartRate(weekWorkouts);

    // Calculate variance from previous week
    let paceVariance = 0;
    if (i > 0) {
      const prevWeek = weeklyGroups[sortedWeeks[i - 1]];
      const prevAvgPace =
        prevWeek.reduce((sum, w) => sum + w.averagePaceSecondsPerKm, 0) /
        prevWeek.length;
      paceVariance = (avgPace - prevAvgPace) / prevAvgPace;
      totalVariance += Math.abs(paceVariance);
    }

    weeklyTrends.push({
      weekNumber,
      completionRate: weekWorkouts.length / 5, // Assuming 5 planned workouts/week
      avgPaceVariance: paceVariance,
      avgHeartRate,
    });

    // Check for overtraining signs
    if (avgHeartRate && avgHeartRate > 160) {
      consecutiveHighHR++;
    } else {
      consecutiveHighHR = 0;
    }

    // Check volume patterns
    if (weekDistance < 20) {
      consecutiveLowVolume++;
      consecutiveHighVolume = 0;
    } else if (weekDistance > 50) {
      consecutiveHighVolume++;
      consecutiveLowVolume = 0;
    } else {
      consecutiveLowVolume = 0;
      consecutiveHighVolume = 0;
    }
  }

  // Determine pattern
  let pattern: TrainingPattern;
  let confidence: number;
  let heartRateConcern = false;
  let recoveryNeeded = false;

  if (consecutiveHighHR >= 2) {
    pattern = "overtraining";
    confidence = 0.8;
    heartRateConcern = true;
    recoveryNeeded = true;
    details.push("Heart rate consistently elevated over multiple weeks");
  } else if (consecutiveLowVolume >= 2) {
    pattern = "undertraining";
    confidence = 0.75;
    details.push("Training volume has been low for consecutive weeks");
  } else if (totalVariance / sortedWeeks.length > 0.15) {
    pattern = "irregular";
    confidence = 0.7;
    details.push("Training pace varies significantly between weeks");
  } else {
    pattern = "consistent";
    confidence = 0.85;
    details.push("Training is progressing consistently");
  }

  // Add additional observations
  if (weeklyTrends.length > 0) {
    const latestTrend = weeklyTrends[weeklyTrends.length - 1];
    if (latestTrend.completionRate < 0.6) {
      details.push("Recent workout completion rate is below expectations");
    }
    if (latestTrend.avgPaceVariance < -0.05) {
      details.push("Pace is improving week over week");
    }
  }

  return {
    pattern,
    confidence,
    details,
    weeklyTrends,
    heartRateConcern,
    recoveryNeeded,
  };
}

/**
 * Generate plan adjustments based on performance analysis
 */
export function generateAdjustments(
  plan: TrainingPlan,
  performanceAnalysis: PerformanceAnalysis,
  patternAnalysis: PatternAnalysis
): AdjustmentPlan {
  const adjustments: Adjustment[] = [];
  let urgency: "low" | "medium" | "high" = "low";
  const summaryParts: string[] = [];

  // Handle overtraining pattern (highest priority)
  if (patternAnalysis.pattern === "overtraining" || patternAnalysis.recoveryNeeded) {
    urgency = "high";
    adjustments.push({
      type: "recovery",
      target: "increase",
      percentChange: Math.min(MAX_ADJUSTMENT_PERCENT, 0.1),
      reason: "Signs of overtraining detected - increasing recovery time",
      affectedWorkoutTypes: ["easy", "long"],
    });
    adjustments.push({
      type: "intensity",
      target: "decrease",
      percentChange: Math.min(MAX_ADJUSTMENT_PERCENT, 0.08),
      reason: "Reducing intensity to allow for recovery",
      affectedWorkoutTypes: ["tempo", "interval"],
    });
    summaryParts.push("Recovery focus recommended due to overtraining signs");
  }

  // Handle undertraining pattern
  if (patternAnalysis.pattern === "undertraining") {
    urgency = urgency === "high" ? "high" : "medium";
    adjustments.push({
      type: "volume",
      target: "decrease",
      percentChange: Math.min(MAX_ADJUSTMENT_PERCENT, 0.1),
      reason: "Reducing planned volume to match current capacity",
      affectedWorkoutTypes: ["easy", "long", "tempo"],
    });
    summaryParts.push("Volume reduction suggested to improve consistency");
  }

  // Handle pace performance
  if (performanceAnalysis.trend === "exceeding" && performanceAnalysis.workoutsAnalyzed >= 3) {
    const adjustPercent = Math.min(
      MAX_ADJUSTMENT_PERCENT,
      Math.abs(performanceAnalysis.avgPaceDifferencePercent) * 0.5
    );
    adjustments.push({
      type: "pace",
      target: "increase",
      percentChange: adjustPercent,
      reason: `Completing workouts ${(performanceAnalysis.avgPaceDifferencePercent * 100).toFixed(1)}% faster than targets`,
      affectedWorkoutTypes: ["easy", "tempo", "long"],
    });
    summaryParts.push("Pace targets can be increased based on performance");
  }

  if (performanceAnalysis.trend === "struggling" && performanceAnalysis.workoutsAnalyzed >= 3) {
    const adjustPercent = Math.min(
      MAX_ADJUSTMENT_PERCENT,
      Math.abs(performanceAnalysis.avgPaceDifferencePercent) * 0.3
    );
    adjustments.push({
      type: "pace",
      target: "decrease",
      percentChange: adjustPercent,
      reason: `Struggling to meet current pace targets`,
      affectedWorkoutTypes: ["easy", "tempo", "long"],
    });
    urgency = urgency === "high" ? "high" : "medium";
    summaryParts.push("Pace targets adjusted down for achievability");
  }

  // Handle missed workouts
  if (performanceAnalysis.completionRate < (1 - MISSED_WORKOUT_THRESHOLD)) {
    adjustments.push({
      type: "volume",
      target: "decrease",
      percentChange: Math.min(MAX_ADJUSTMENT_PERCENT, 0.08),
      reason: `Only ${(performanceAnalysis.completionRate * 100).toFixed(0)}% of planned volume completed`,
      affectedWorkoutTypes: ["easy", "long"],
    });
    urgency = urgency === "high" ? "high" : "medium";
    summaryParts.push("Volume reduced to improve workout completion rate");
  }

  // Handle high heart rate concern
  if (patternAnalysis.heartRateConcern) {
    if (!adjustments.some((a) => a.type === "recovery")) {
      adjustments.push({
        type: "recovery",
        target: "increase",
        percentChange: Math.min(MAX_ADJUSTMENT_PERCENT, 0.05),
        reason: "Heart rate data suggests need for more recovery",
        affectedWorkoutTypes: ["easy"],
      });
    }
    summaryParts.push("Additional recovery recommended based on heart rate data");
  }

  // Default summary if no adjustments
  if (adjustments.length === 0) {
    summaryParts.push("Current plan is well-suited to your performance. No adjustments needed.");
  }

  return {
    adjustments,
    summary: summaryParts.join(". "),
    urgency,
    recommendedDate: new Date().toISOString().split("T")[0],
  };
}

/**
 * Apply adjustments to future workouts in the plan
 */
export function applyAdjustments(
  plan: TrainingPlan,
  adjustmentPlan: AdjustmentPlan
): TrainingPlan {
  if (adjustmentPlan.adjustments.length === 0) {
    return plan;
  }

  const today = new Date().toISOString().split("T")[0];
  const updatedWeeks: WeekPlan[] = [];

  // Calculate combined adjustments by type
  const combinedAdjustments = combineAdjustments(adjustmentPlan.adjustments);

  for (const week of plan.weeks) {
    const updatedWorkouts: PlannedWorkout[] = [];

    for (const workout of week.workouts) {
      // Only modify future workouts
      if (workout.date <= today || workout.status === "completed") {
        updatedWorkouts.push(workout);
        continue;
      }

      // Apply relevant adjustments
      let updatedWorkout = { ...workout };

      // Apply pace adjustments
      if (combinedAdjustments.pace && shouldAdjustWorkout(workout.type, combinedAdjustments.pace.affectedWorkoutTypes)) {
        updatedWorkout = adjustWorkoutPace(updatedWorkout, combinedAdjustments.pace, plan.paceZones);
      }

      // Apply volume adjustments
      if (combinedAdjustments.volume && shouldAdjustWorkout(workout.type, combinedAdjustments.volume.affectedWorkoutTypes)) {
        updatedWorkout = adjustWorkoutVolume(updatedWorkout, combinedAdjustments.volume);
      }

      // Apply intensity adjustments
      if (combinedAdjustments.intensity && shouldAdjustWorkout(workout.type, combinedAdjustments.intensity.affectedWorkoutTypes)) {
        updatedWorkout = adjustWorkoutIntensity(updatedWorkout, combinedAdjustments.intensity, plan.paceZones);
      }

      // Mark as AI-adjusted
      updatedWorkout.aiGenerated = true;

      updatedWorkouts.push(updatedWorkout);
    }

    // Recalculate week total distance
    const newTotalDistance = updatedWorkouts.reduce(
      (sum, w) => sum + w.totalDistanceKm,
      0
    );

    updatedWeeks.push({
      ...week,
      workouts: updatedWorkouts,
      totalDistanceKm: newTotalDistance,
    });
  }

  return {
    ...plan,
    weeks: updatedWeeks,
    lastAdjustedAt: new Date().toISOString(),
  };
}

// Helper functions

function groupWorkoutsByWeek(
  workouts: CompletedWorkout[]
): Record<string, CompletedWorkout[]> {
  const groups: Record<string, CompletedWorkout[]> = {};

  for (const workout of workouts) {
    const date = new Date(workout.date);
    const weekStart = getWeekStart(date);
    const weekKey = weekStart.toISOString().split("T")[0];

    if (!groups[weekKey]) {
      groups[weekKey] = [];
    }
    groups[weekKey].push(workout);
  }

  return groups;
}

function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}

function calculateAvgHeartRate(workouts: CompletedWorkout[]): number | null {
  const withHR = workouts.filter((w) => w.heartRate);
  if (withHR.length === 0) return null;
  return (
    withHR.reduce((sum, w) => sum + (w.heartRate?.average || 0), 0) /
    withHR.length
  );
}

function combineAdjustments(
  adjustments: Adjustment[]
): Record<string, Adjustment> {
  const combined: Record<string, Adjustment> = {};

  for (const adj of adjustments) {
    if (!combined[adj.type]) {
      combined[adj.type] = { ...adj };
    } else {
      // Combine percentages (cap at MAX_ADJUSTMENT_PERCENT)
      combined[adj.type].percentChange = Math.min(
        MAX_ADJUSTMENT_PERCENT,
        combined[adj.type].percentChange + adj.percentChange
      );
      combined[adj.type].reason += `; ${adj.reason}`;
      combined[adj.type].affectedWorkoutTypes = [
        ...new Set([
          ...combined[adj.type].affectedWorkoutTypes,
          ...adj.affectedWorkoutTypes,
        ]),
      ];
    }
  }

  return combined;
}

function shouldAdjustWorkout(
  workoutType: string,
  affectedTypes: string[]
): boolean {
  return affectedTypes.includes(workoutType) || affectedTypes.includes("all");
}

function adjustWorkoutPace(
  workout: PlannedWorkout,
  adjustment: Adjustment,
  paceZones: PaceZones
): PlannedWorkout {
  const factor =
    adjustment.target === "increase"
      ? 1 - adjustment.percentChange
      : 1 + adjustment.percentChange;

  const updatedSegments = workout.segments.map((segment) => ({
    ...segment,
    targetPaceSecondsPerKm: segment.targetPaceSecondsPerKm
      ? Math.round(segment.targetPaceSecondsPerKm * factor)
      : undefined,
    durationMinutes: segment.durationMinutes
      ? Math.round(segment.durationMinutes * (adjustment.target === "increase" ? factor : 1 / factor) * 10) / 10
      : undefined,
  }));

  const newDuration = updatedSegments.reduce(
    (sum, s) => sum + (s.durationMinutes || 0),
    0
  );

  return {
    ...workout,
    segments: updatedSegments,
    totalDurationMinutes: Math.round(newDuration),
  };
}

function adjustWorkoutVolume(
  workout: PlannedWorkout,
  adjustment: Adjustment
): PlannedWorkout {
  const factor =
    adjustment.target === "increase"
      ? 1 + adjustment.percentChange
      : 1 - adjustment.percentChange;

  const newDistance = Math.round(workout.totalDistanceKm * factor * 10) / 10;

  const updatedSegments = workout.segments.map((segment) => ({
    ...segment,
    distanceKm: segment.distanceKm
      ? Math.round(segment.distanceKm * factor * 10) / 10
      : undefined,
    durationMinutes: segment.durationMinutes
      ? Math.round(segment.durationMinutes * factor * 10) / 10
      : undefined,
  }));

  const newDuration = updatedSegments.reduce(
    (sum, s) => sum + (s.durationMinutes || 0),
    0
  );

  return {
    ...workout,
    segments: updatedSegments,
    totalDistanceKm: newDistance,
    totalDurationMinutes: Math.round(newDuration),
  };
}

function adjustWorkoutIntensity(
  workout: PlannedWorkout,
  adjustment: Adjustment,
  paceZones: PaceZones
): PlannedWorkout {
  // For intensity adjustments, slow down interval/tempo paces
  const factor =
    adjustment.target === "increase"
      ? 1 - adjustment.percentChange
      : 1 + adjustment.percentChange;

  const updatedSegments = workout.segments.map((segment) => {
    // Only adjust main and interval segments, not warmup/cooldown
    if (segment.type === "main" || segment.type === "interval") {
      return {
        ...segment,
        targetPaceSecondsPerKm: segment.targetPaceSecondsPerKm
          ? Math.round(segment.targetPaceSecondsPerKm * factor)
          : undefined,
      };
    }
    return segment;
  });

  return {
    ...workout,
    segments: updatedSegments,
  };
}
