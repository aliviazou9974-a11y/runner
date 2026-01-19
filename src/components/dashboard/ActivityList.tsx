// src/components/dashboard/ActivityList.tsx
import React from "react";
import { View, Text } from "react-native";
import { CompletedWorkout } from "../../types";
import { formatDisplayDate } from "../../utils/dateUtils";

interface ActivityListProps {
  workouts: CompletedWorkout[];
  emptyMessage?: string;
}

function formatPace(secondsPerKm: number): string {
  const minutes = Math.floor(secondsPerKm / 60);
  const seconds = Math.round(secondsPerKm % 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")} /km`;
}

function formatDistance(km: number): string {
  return `${km.toFixed(1)} km`;
}

export default function ActivityList({
  workouts,
  emptyMessage = "No recent activities",
}: ActivityListProps) {
  if (workouts.length === 0) {
    return (
      <View
        className="bg-surface rounded-2xl p-4 shadow-sm"
        style={{
          shadowColor: "#000",
          shadowOpacity: 0.05,
          shadowRadius: 4,
          shadowOffset: { width: 0, height: 2 },
        }}
      >
        <Text className="text-sm font-medium text-textSecondary mb-3">
          Recent Activity
        </Text>
        <View className="items-center py-6">
          <Text className="text-textSecondary">{emptyMessage}</Text>
        </View>
      </View>
    );
  }

  return (
    <View
      className="bg-surface rounded-2xl p-4 shadow-sm"
      style={{
        shadowColor: "#000",
        shadowOpacity: 0.05,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
      }}
    >
      <Text className="text-sm font-medium text-textSecondary mb-3">
        Recent Activity
      </Text>
      {workouts.map((workout, index) => (
        <View
          key={workout.id}
          className={`flex-row items-center py-3 ${
            index < workouts.length - 1 ? "border-b border-gray-100" : ""
          }`}
        >
          {/* Activity Icon */}
          <View className="w-10 h-10 rounded-full bg-primary/10 items-center justify-center mr-3">
            <Text className="text-primary text-lg">
              {workout.source === "healthkit" ? "H" : "M"}
            </Text>
          </View>

          {/* Activity Details */}
          <View className="flex-1">
            <Text className="text-text font-medium">
              {formatDistance(workout.distanceKm)}
            </Text>
            <Text className="text-textSecondary text-sm">
              {formatDisplayDate(workout.date)}
            </Text>
          </View>

          {/* Pace */}
          <View className="items-end">
            <Text className="text-text font-medium">
              {formatPace(workout.averagePaceSecondsPerKm)}
            </Text>
            <Text className="text-textSecondary text-sm">
              {Math.round(workout.durationMinutes)} min
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}
