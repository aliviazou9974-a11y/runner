// src/hooks/usePlanAdjustment.ts
import { useState, useCallback, useMemo } from "react";
import { usePlanStore } from "../stores/planStore";
import { useWorkoutStore } from "../stores/workoutStore";
import {
  analyzePerformance,
  detectPatterns,
  generateAdjustments,
  applyAdjustments,
  PerformanceAnalysis,
  PatternAnalysis,
  AdjustmentPlan,
  PerformanceTrend,
  TrainingPattern,
} from "../services/planAdjuster";
import { TrainingPlan, PlannedWorkout, CompletedWorkout } from "../types";

interface UsePlanAdjustmentReturn {
  // Analysis state
  performanceAnalysis: PerformanceAnalysis | null;
  patternAnalysis: PatternAnalysis | null;
  adjustmentPlan: AdjustmentPlan | null;

  // Status
  isAnalyzing: boolean;
  hasAnalysis: boolean;
  lastAnalyzedAt: string | null;

  // Computed properties
  needsAdjustment: boolean;
  adjustmentUrgency: "low" | "medium" | "high" | null;
  performanceTrend: PerformanceTrend | null;
  trainingPattern: TrainingPattern | null;

  // Actions
  runAnalysis: () => Promise<void>;
  applyRecommendedAdjustments: () => Promise<void>;
  dismissAdjustments: () => void;
  getAdjustmentSummary: () => string;
}

export function usePlanAdjustment(): UsePlanAdjustmentReturn {
  const { plan, savePlan } = usePlanStore();
  const { completedWorkouts } = useWorkoutStore();

  const [performanceAnalysis, setPerformanceAnalysis] =
    useState<PerformanceAnalysis | null>(null);
  const [patternAnalysis, setPatternAnalysis] =
    useState<PatternAnalysis | null>(null);
  const [adjustmentPlan, setAdjustmentPlan] = useState<AdjustmentPlan | null>(
    null
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastAnalyzedAt, setLastAnalyzedAt] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  // Extract all planned workouts from the plan
  const plannedWorkouts = useMemo<PlannedWorkout[]>(() => {
    if (!plan) return [];
    return plan.weeks.flatMap((week) => week.workouts);
  }, [plan]);

  // Filter to recent completed workouts (last 4 weeks)
  const recentCompletedWorkouts = useMemo<CompletedWorkout[]>(() => {
    const fourWeeksAgo = new Date();
    fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);
    const cutoffDate = fourWeeksAgo.toISOString().split("T")[0];

    return completedWorkouts.filter((w) => w.date >= cutoffDate);
  }, [completedWorkouts]);

  // Run the analysis pipeline
  const runAnalysis = useCallback(async () => {
    if (!plan || recentCompletedWorkouts.length === 0) {
      return;
    }

    setIsAnalyzing(true);
    setDismissed(false);

    try {
      // Step 1: Analyze performance (actual vs planned)
      const perfAnalysis = analyzePerformance(
        recentCompletedWorkouts,
        plannedWorkouts
      );
      setPerformanceAnalysis(perfAnalysis);

      // Step 2: Detect training patterns
      const patterns = detectPatterns(recentCompletedWorkouts);
      setPatternAnalysis(patterns);

      // Step 3: Generate adjustment recommendations
      const adjustments = generateAdjustments(plan, perfAnalysis, patterns);
      setAdjustmentPlan(adjustments);

      setLastAnalyzedAt(new Date().toISOString());
    } catch (error) {
      console.error("Error running plan adjustment analysis:", error);
    } finally {
      setIsAnalyzing(false);
    }
  }, [plan, recentCompletedWorkouts, plannedWorkouts]);

  // Apply the recommended adjustments to the plan
  const applyRecommendedAdjustments = useCallback(async () => {
    if (!plan || !adjustmentPlan || adjustmentPlan.adjustments.length === 0) {
      return;
    }

    try {
      const updatedPlan = applyAdjustments(plan, adjustmentPlan);
      await savePlan(updatedPlan);

      // Clear adjustment state after applying
      setAdjustmentPlan(null);
      setPerformanceAnalysis(null);
      setPatternAnalysis(null);
    } catch (error) {
      console.error("Error applying plan adjustments:", error);
      throw error;
    }
  }, [plan, adjustmentPlan, savePlan]);

  // Dismiss current adjustment suggestions
  const dismissAdjustments = useCallback(() => {
    setDismissed(true);
    setAdjustmentPlan(null);
  }, []);

  // Get a human-readable summary of adjustments
  const getAdjustmentSummary = useCallback((): string => {
    if (!adjustmentPlan) {
      return "No analysis available. Run analysis to get recommendations.";
    }

    if (adjustmentPlan.adjustments.length === 0) {
      return "Your training is on track! No adjustments needed.";
    }

    return adjustmentPlan.summary;
  }, [adjustmentPlan]);

  // Computed: Does the plan need adjustment?
  const needsAdjustment = useMemo(() => {
    if (dismissed) return false;
    return (
      adjustmentPlan !== null &&
      adjustmentPlan.adjustments.length > 0
    );
  }, [adjustmentPlan, dismissed]);

  // Computed: Has analysis been run?
  const hasAnalysis = useMemo(() => {
    return performanceAnalysis !== null || patternAnalysis !== null;
  }, [performanceAnalysis, patternAnalysis]);

  // Computed properties for quick access
  const adjustmentUrgency = useMemo(() => {
    return adjustmentPlan?.urgency ?? null;
  }, [adjustmentPlan]);

  const performanceTrend = useMemo(() => {
    return performanceAnalysis?.trend ?? null;
  }, [performanceAnalysis]);

  const trainingPattern = useMemo(() => {
    return patternAnalysis?.pattern ?? null;
  }, [patternAnalysis]);

  return {
    // Analysis state
    performanceAnalysis,
    patternAnalysis,
    adjustmentPlan,

    // Status
    isAnalyzing,
    hasAnalysis,
    lastAnalyzedAt,

    // Computed properties
    needsAdjustment,
    adjustmentUrgency,
    performanceTrend,
    trainingPattern,

    // Actions
    runAnalysis,
    applyRecommendedAdjustments,
    dismissAdjustments,
    getAdjustmentSummary,
  };
}

// Additional hook for auto-running analysis on mount/data change
export function usePlanAdjustmentWithAutoAnalysis(
  autoRunInterval: number = 24 * 60 * 60 * 1000 // Default: once per day
): UsePlanAdjustmentReturn {
  const adjustment = usePlanAdjustment();
  const { completedWorkouts } = useWorkoutStore();
  const { plan } = usePlanStore();

  // Auto-run analysis when data changes or interval passes
  useMemo(() => {
    const shouldAutoRun =
      plan !== null &&
      completedWorkouts.length >= 3 &&
      (!adjustment.lastAnalyzedAt ||
        Date.now() - new Date(adjustment.lastAnalyzedAt).getTime() >
          autoRunInterval);

    if (shouldAutoRun && !adjustment.isAnalyzing) {
      // Delay to avoid running during initial render
      const timer = setTimeout(() => {
        adjustment.runAnalysis();
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [
    plan,
    completedWorkouts.length,
    adjustment.lastAnalyzedAt,
    autoRunInterval,
    adjustment.isAnalyzing,
    adjustment.runAnalysis,
  ]);

  return adjustment;
}
