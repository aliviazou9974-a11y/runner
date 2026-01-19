// src/screens/dashboard/DashboardScreen.tsx
import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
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
  const { plan, skipToNextPhase } = usePlanStore();
  const { completedWorkouts, getWorkoutsInRange } = useWorkoutStore();
  const [isSkipping, setIsSkipping] = useState(false);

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

  // Handler for skipping to next phase
  const handleSkipPhase = () => {
    Alert.alert(
      "Skip to Next Phase",
      "Are you sure you want to advance to the next training phase? This is recommended only if you feel ready for more intense workouts.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Skip Phase",
          style: "destructive",
          onPress: async () => {
            setIsSkipping(true);
            try {
              const result = await skipToNextPhase();
              if (result.success) {
                Alert.alert("Phase Advanced", result.message);
              } else {
                Alert.alert("Cannot Skip", result.message);
              }
            } catch (error) {
              Alert.alert("Error", "Failed to skip phase. Please try again.");
            } finally {
              setIsSkipping(false);
            }
          },
        },
      ]
    );
  };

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
    <SafeAreaView className="flex-1 bg-background" edges={["top", "left", "right"]}>
      <ScrollView
        style={{ flex: 1 }}
        bounces={true}
        alwaysBounceVertical={true}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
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

        {/* Skip Phase Button */}
        {trainingPhaseData.currentPhase !== "taper" && (
          <TouchableOpacity
            onPress={handleSkipPhase}
            disabled={isSkipping}
            className="mb-4 bg-surface border border-border rounded-xl p-4 flex-row items-center justify-center"
          >
            <Ionicons name="play-skip-forward" size={20} color="#8B5CF6" />
            <Text className="text-primary font-semibold ml-2">
              {isSkipping ? "Skipping..." : "Skip to Next Phase"}
            </Text>
          </TouchableOpacity>
        )}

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
