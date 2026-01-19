// src/screens/home/HomeScreen.tsx
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { View, Text, ScrollView, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, CompositeNavigationProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { addWeeks, startOfWeek, format } from "date-fns";

import { RootStackParamList, TabParamList } from "../../navigation/types";
import { usePlanStore } from "../../stores/planStore";
import { useWorkoutStore } from "../../stores/workoutStore";
import { getWeekDates, formatDate, isTodayDate } from "../../utils/dateUtils";
import { PlannedWorkout } from "../../types";

import WeekHeader from "../../components/calendar/WeekHeader";
import DayCard from "../../components/calendar/DayCard";

type HomeScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, "Home">,
  NativeStackNavigationProp<RootStackParamList>
>;

export default function HomeScreen() {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const { plan, workouts, isLoading: isPlanLoading, loadPlan } = usePlanStore();
  const { completedWorkouts, isLoading: isWorkoutsLoading, loadCompletedWorkouts } = useWorkoutStore();

  const [currentWeekStart, setCurrentWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [refreshing, setRefreshing] = useState(false);

  // Get the dates for the current week
  const weekDates = useMemo(() => getWeekDates(currentWeekStart), [currentWeekStart]);

  // Build a map of workouts by date for quick lookup (supports multiple per day)
  const workoutsByDate = useMemo(() => {
    const map = new Map<string, PlannedWorkout[]>();

    workouts.forEach((workout) => {
      const existing = map.get(workout.date) || [];
      existing.push(workout);
      map.set(workout.date, existing);
    });

    return map;
  }, [workouts]);

  // Get workouts for the current week
  const weekWorkouts = useMemo(() => {
    return weekDates.map((date) => {
      const dateStr = formatDate(date);
      return {
        date,
        dateStr,
        workouts: workoutsByDate.get(dateStr) || [],
        isToday: isTodayDate(dateStr),
      };
    });
  }, [weekDates, workoutsByDate]);

  // Navigation handlers
  const handlePreviousWeek = useCallback(() => {
    setCurrentWeekStart((prev) => addWeeks(prev, -1));
  }, []);

  const handleNextWeek = useCallback(() => {
    setCurrentWeekStart((prev) => addWeeks(prev, 1));
  }, []);

  const handleWorkoutPress = useCallback(
    (workout: PlannedWorkout, dateStr: string) => {
      navigation.navigate("WorkoutDetail", {
        workoutId: workout.id,
        date: dateStr,
      });
    },
    [navigation]
  );

  // Refresh handler
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadPlan(), loadCompletedWorkouts()]);
    setRefreshing(false);
  }, [loadPlan, loadCompletedWorkouts]);

  // Calculate weekly summary
  const weekSummary = useMemo(() => {
    const allWorkoutsThisWeek = weekWorkouts
      .flatMap((w) => w.workouts)
      .filter((w) => w.type !== "rest");

    const totalDistance = allWorkoutsThisWeek.reduce(
      (sum, w) => sum + (w.totalDistanceKm || 0),
      0
    );
    const totalDuration = allWorkoutsThisWeek.reduce(
      (sum, w) => sum + (w.totalDurationMinutes || 0),
      0
    );
    const workoutCount = allWorkoutsThisWeek.length;
    const completedCount = allWorkoutsThisWeek.filter(
      (w) => w.status === "completed"
    ).length;

    return {
      totalDistance,
      totalDuration,
      workoutCount,
      completedCount,
    };
  }, [weekWorkouts]);

  const isLoading = isPlanLoading || isWorkoutsLoading;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top", "left", "right"]}>
      {/* Header */}
      <View className="px-4 pt-4 pb-2">
        <Text className="text-2xl font-bold text-text">Weekly Plan</Text>
      </View>

      {/* Week Navigation */}
      <WeekHeader
        currentWeekStart={currentWeekStart}
        onPreviousWeek={handlePreviousWeek}
        onNextWeek={handleNextWeek}
      />

      {/* Week Summary */}
      <View className="flex-row justify-around py-3 px-4 bg-surface border-b border-gray-100">
        <View className="items-center">
          <Text className="text-lg font-bold text-text">
            {weekSummary.totalDistance.toFixed(1)}
          </Text>
          <Text className="text-xs text-textSecondary">km</Text>
        </View>
        <View className="items-center">
          <Text className="text-lg font-bold text-text">
            {Math.round(weekSummary.totalDuration)}
          </Text>
          <Text className="text-xs text-textSecondary">min</Text>
        </View>
        <View className="items-center">
          <Text className="text-lg font-bold text-text">
            {weekSummary.completedCount}/{weekSummary.workoutCount}
          </Text>
          <Text className="text-xs text-textSecondary">done</Text>
        </View>
      </View>

      {/* Day Cards */}
      <View style={{ flex: 1 }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 16, paddingBottom: 100 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
          showsVerticalScrollIndicator={false}
          bounces={true}
          alwaysBounceVertical={true}
        >
        {isLoading ? (
          <View className="items-center justify-center py-8">
            <Text className="text-textSecondary">Loading...</Text>
          </View>
        ) : (
          <>
            {weekWorkouts.map(({ date, dateStr, workouts: dayWorkouts, isToday }) => (
              <DayCard
                key={dateStr}
                date={date}
                workouts={dayWorkouts}
                isToday={isToday}
                onWorkoutPress={(workout) => handleWorkoutPress(workout, dateStr)}
              />
            ))}

            {!plan && workouts.length === 0 && (
              <View className="items-center justify-center py-8 mt-4 bg-surface rounded-xl border border-gray-100">
                <Text className="text-lg font-semibold text-text mb-2">
                  No Training Plan
                </Text>
                <Text className="text-textSecondary text-center px-4">
                  Complete the onboarding to generate your personalized training plan.
                </Text>
              </View>
            )}
          </>
        )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
