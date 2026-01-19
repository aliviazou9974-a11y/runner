// src/screens/dashboard/DashboardScreen.tsx
import React, { useMemo } from "react";
import { View, Text, ScrollView, SafeAreaView } from "react-native";
import { useUserStore } from "../../stores/userStore";
import { usePlanStore } from "../../stores/planStore";
import { useWorkoutStore } from "../../stores/workoutStore";
import {
  getDaysUntil,
  getWeekDates,
  formatDate,
} from "../../utils/dateUtils";
import { TrainingPhase, CompletedWorkout } from "../../types";
import StatCard from "../../components/dashboard/StatCard";
import PhaseIndicator from "../../components/dashboard/PhaseIndicator";
import ActivityList from "../../components/dashboard/ActivityList";

export default function DashboardScreen() {
  const { profile } = useUserStore();
  const { plan } = usePlanStore();
  const { completedWorkouts, getWorkoutsInRange } = useWorkoutStore();

  // Calculate days until marathon
  const daysUntilMarathon = useMemo(() => {
    if (!profile?.marathonDate) return null;
    return getDaysUntil(profile.marathonDate);
  }, [profile?.marathonDate]);

  // Get current week's dates and workouts
  const weekStats = useMemo(() => {
    const today = new Date();
    const weekDates = getWeekDates(today);
    const startDate = formatDate(weekDates[0]);
    const endDate = formatDate(weekDates[6]);

    // Get completed workouts this week
    const weekCompletedWorkouts = getWorkoutsInRange(startDate, endDate);
    const completedDistanceKm = weekCompletedWorkouts.reduce(
      (sum, w) => sum + w.distanceKm,
      0
    );

    // Get planned workouts this week from plan
    let plannedDistanceKm = 0;
    let plannedWorkoutsCount = 0;

    if (plan?.weeks) {
      for (const week of plan.weeks) {
        for (const workout of week.workouts) {
          if (workout.date >= startDate && workout.date <= endDate) {
            plannedDistanceKm += workout.totalDistanceKm;
            plannedWorkoutsCount++;
          }
        }
      }
    }

    // Calculate compliance percentage
    const compliancePercent =
      plannedDistanceKm > 0
        ? Math.round((completedDistanceKm / plannedDistanceKm) * 100)
        : 0;

    return {
      completedWorkouts: weekCompletedWorkouts.length,
      completedDistanceKm,
      plannedDistanceKm,
      plannedWorkoutsCount,
      compliancePercent: Math.min(compliancePercent, 100),
    };
  }, [plan, getWorkoutsInRange]);

  // Get current training phase
  const trainingPhaseData = useMemo(() => {
    if (!plan?.weeks || plan.weeks.length === 0) {
      return {
        currentPhase: "base" as TrainingPhase,
        currentWeek: 1,
        totalWeeks: 16,
      };
    }

    const currentWeek = plan.currentWeek || 1;
    const totalWeeks = plan.weeks.length;

    // Find current phase from the plan
    const currentWeekPlan = plan.weeks.find(
      (w) => w.weekNumber === currentWeek
    );
    const currentPhase = currentWeekPlan?.phase || "base";

    return {
      currentPhase,
      currentWeek,
      totalWeeks,
    };
  }, [plan]);

  // Get last 5 completed workouts
  const recentWorkouts = useMemo(() => {
    return completedWorkouts.slice(0, 5);
  }, [completedWorkouts]);

  // Format marathon date for display
  const marathonDateDisplay = useMemo(() => {
    if (!profile?.marathonDate) return null;
    const date = new Date(profile.marathonDate);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }, [profile?.marathonDate]);

  // If no profile yet, show empty state
  if (!profile) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center p-4">
          <Text className="text-2xl font-bold text-text">Dashboard</Text>
          <Text className="text-textSecondary mt-2">
            Complete onboarding to see your training stats
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Text className="text-2xl font-bold text-text mb-6">Dashboard</Text>

        {/* Countdown Card */}
        {daysUntilMarathon !== null && (
          <View className="mb-4">
            <StatCard
              title="Days Until Marathon"
              value={daysUntilMarathon}
              subtitle={marathonDateDisplay || undefined}
              variant={daysUntilMarathon <= 7 ? "warning" : "highlight"}
            />
          </View>
        )}

        {/* Weekly Stats Row */}
        <View className="flex-row mb-4">
          <View className="flex-1 mr-2">
            <StatCard
              title="Distance This Week"
              value={`${weekStats.completedDistanceKm.toFixed(1)}`}
              subtitle={`/ ${weekStats.plannedDistanceKm.toFixed(1)} km planned`}
            />
          </View>
          <View className="flex-1 ml-2">
            <StatCard
              title="Workouts Done"
              value={weekStats.completedWorkouts}
              subtitle={`/ ${weekStats.plannedWorkoutsCount} planned`}
            />
          </View>
        </View>

        {/* Compliance Card */}
        <View className="mb-4">
          <StatCard
            title="Weekly Compliance"
            value={`${weekStats.compliancePercent}%`}
            subtitle="of planned distance completed"
            variant={
              weekStats.compliancePercent >= 90
                ? "success"
                : weekStats.compliancePercent >= 70
                ? "default"
                : "warning"
            }
          />
        </View>

        {/* Training Phase Indicator */}
        <View className="mb-4">
          <PhaseIndicator
            currentPhase={trainingPhaseData.currentPhase}
            currentWeek={trainingPhaseData.currentWeek}
            totalWeeks={trainingPhaseData.totalWeeks}
          />
        </View>

        {/* Recent Activity */}
        <View className="mb-4">
          <ActivityList
            workouts={recentWorkouts}
            emptyMessage="No workouts completed yet"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
