// src/screens/home/HomeScreen.tsx
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { View, Text, SafeAreaView, ScrollView, RefreshControl } from "react-native";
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
  const { plan, isLoading: isPlanLoading, loadPlan } = usePlanStore();
  const { completedWorkouts, isLoading: isWorkoutsLoading, loadCompletedWorkouts } = useWorkoutStore();

  const [currentWeekStart, setCurrentWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [refreshing, setRefreshing] = useState(false);

  // Get the dates for the current week
  const weekDates = useMemo(() => getWeekDates(currentWeekStart), [currentWeekStart]);

  // Build a map of workouts by date for quick lookup
  const workoutsByDate = useMemo(() => {
    const map = new Map<string, PlannedWorkout>();

    if (plan?.weeks) {
      plan.weeks.forEach((week) => {
        week.workouts.forEach((workout) => {
          map.set(workout.date, workout);
        });
      });
    }

    return map;
  }, [plan]);

  // Get workouts for the current week
  const weekWorkouts = useMemo(() => {
    return weekDates.map((date) => {
      const dateStr = formatDate(date);
      return {
        date,
        dateStr,
        workout: workoutsByDate.get(dateStr),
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
    (workout: PlannedWorkout | undefined, dateStr: string) => {
      if (workout) {
        navigation.navigate("WorkoutDetail", {
          workoutId: workout.id,
          date: dateStr,
        });
      }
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
    const workoutsThisWeek = weekWorkouts
      .filter((w) => w.workout && w.workout.type !== "rest")
      .map((w) => w.workout!);

    const totalDistance = workoutsThisWeek.reduce(
      (sum, w) => sum + (w.totalDistanceKm || 0),
      0
    );
    const totalDuration = workoutsThisWeek.reduce(
      (sum, w) => sum + (w.totalDurationMinutes || 0),
      0
    );
    const workoutCount = workoutsThisWeek.length;
    const completedCount = workoutsThisWeek.filter(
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
    <SafeAreaView className="flex-1 bg-background">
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
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-4"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View className="items-center justify-center py-8">
            <Text className="text-textSecondary">Loading...</Text>
          </View>
        ) : (
          <>
            {weekWorkouts.map(({ date, dateStr, workout, isToday }) => (
              <DayCard
                key={dateStr}
                date={date}
                workout={workout}
                isToday={isToday}
                onPress={() => handleWorkoutPress(workout, dateStr)}
              />
            ))}

            {!plan && (
              <View className="items-center justify-center py-8 mt-4 bg-surface rounded-xl border border-gray-100">
                <Text className="text-lg font-semibold text-text mb-2">
                  No Training Plan
                </Text>
                <Text className="text-textSecondary text-center px-4">
                  Complete the onboarding to generate your personalized marathon training plan.
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
