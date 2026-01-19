// src/components/workout/WorkoutHeader.tsx
import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PlannedWorkout, WorkoutType } from "../../types";
import { formatFullDate } from "../../utils/dateUtils";
import { formatTime } from "../../utils/paceCalculator";

interface WorkoutHeaderProps {
  workout: PlannedWorkout;
  onBack: () => void;
}

const workoutTypeColors: Record<WorkoutType, string> = {
  easy: "bg-green-500",
  long: "bg-blue-500",
  tempo: "bg-orange-500",
  interval: "bg-red-500",
  strength: "bg-purple-500",
  cross: "bg-teal-500",
  rest: "bg-gray-500",
};

const workoutTypeLabels: Record<WorkoutType, string> = {
  easy: "Easy Run",
  long: "Long Run",
  tempo: "Tempo Run",
  interval: "Intervals",
  strength: "Strength",
  cross: "Cross Training",
  rest: "Rest Day",
};

export default function WorkoutHeader({ workout, onBack }: WorkoutHeaderProps) {
  const formatDistance = (km: number) => {
    return `${km.toFixed(1)} km`;
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) {
      return `${Math.round(minutes)} min`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    if (mins === 0) {
      return `${hours}h`;
    }
    return `${hours}h ${mins}m`;
  };

  return (
    <View className="bg-surface border-b border-border px-4 pb-4">
      <View className="flex-row items-center pt-2 pb-4">
        <TouchableOpacity
          onPress={onBack}
          className="w-10 h-10 items-center justify-center -ml-2"
        >
          <Ionicons name="chevron-back" size={28} color="#8B5CF6" />
        </TouchableOpacity>
        <View className="flex-1" />
      </View>

      <View className="flex-row items-center mb-2">
        <View
          className={`px-3 py-1 rounded-full ${workoutTypeColors[workout.type]}`}
        >
          <Text className="text-xs font-semibold text-white">
            {workoutTypeLabels[workout.type]}
          </Text>
        </View>
        {workout.aiGenerated && (
          <View className="ml-2 px-3 py-1 rounded-full bg-primary/20">
            <Text className="text-xs font-semibold text-primary">
              AI Generated
            </Text>
          </View>
        )}
      </View>

      <Text className="text-2xl font-bold text-text mb-1">{workout.title}</Text>
      <Text className="text-base text-textSecondary mb-4">
        {formatFullDate(workout.date)}
      </Text>

      <View className="flex-row">
        <View className="flex-1 bg-background rounded-xl p-4 mr-2">
          <Text className="text-xs text-textSecondary uppercase mb-1">
            Distance
          </Text>
          <Text className="text-xl font-bold text-text">
            {formatDistance(workout.totalDistanceKm)}
          </Text>
        </View>
        <View className="flex-1 bg-background rounded-xl p-4 ml-2">
          <Text className="text-xs text-textSecondary uppercase mb-1">
            Duration
          </Text>
          <Text className="text-xl font-bold text-text">
            {formatDuration(workout.totalDurationMinutes)}
          </Text>
        </View>
      </View>

      {workout.description && (
        <Text className="text-sm text-textSecondary mt-4">
          {workout.description}
        </Text>
      )}
    </View>
  );
}
