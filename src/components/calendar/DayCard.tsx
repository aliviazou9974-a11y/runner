// src/components/calendar/DayCard.tsx
import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { format } from "date-fns";
import { Ionicons } from "@expo/vector-icons";
import { PlannedWorkout, WorkoutType, WorkoutStatus } from "../../types";

interface DayCardProps {
  date: Date;
  workout?: PlannedWorkout;
  isToday: boolean;
  onPress: () => void;
}

const WORKOUT_TYPE_COLORS: Record<WorkoutType, { bg: string; text: string; border: string }> = {
  easy: { bg: "bg-green-100", text: "text-green-700", border: "border-green-300" },
  long: { bg: "bg-blue-100", text: "text-blue-700", border: "border-blue-300" },
  tempo: { bg: "bg-orange-100", text: "text-orange-700", border: "border-orange-300" },
  interval: { bg: "bg-red-100", text: "text-red-700", border: "border-red-300" },
  rest: { bg: "bg-gray-100", text: "text-gray-500", border: "border-gray-200" },
  strength: { bg: "bg-purple-100", text: "text-purple-700", border: "border-purple-300" },
  cross: { bg: "bg-teal-100", text: "text-teal-700", border: "border-teal-300" },
};

const STATUS_ICONS: Record<WorkoutStatus, { name: keyof typeof Ionicons.glyphMap; color: string }> = {
  planned: { name: "ellipse-outline", color: "#6B7280" },
  completed: { name: "checkmark-circle", color: "#10B981" },
  skipped: { name: "close-circle", color: "#EF4444" },
  modified: { name: "sync-circle", color: "#F59E0B" },
};

function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)}m`;
  }
  return `${km.toFixed(1)} km`;
}

function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${Math.round(minutes)} min`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export default function DayCard({ date, workout, isToday, onPress }: DayCardProps) {
  const dayName = format(date, "EEE");
  const dayNumber = format(date, "d");

  const typeColors = workout
    ? WORKOUT_TYPE_COLORS[workout.type]
    : { bg: "bg-gray-50", text: "text-gray-400", border: "border-gray-100" };

  const statusIcon = workout ? STATUS_ICONS[workout.status] : null;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={!workout}
      className={`
        mb-2 rounded-xl border-2 overflow-hidden
        ${typeColors.border}
        ${isToday ? "border-primary" : ""}
        ${!workout ? "opacity-60" : ""}
      `}
      activeOpacity={workout ? 0.7 : 1}
    >
      {/* Day header */}
      <View
        className={`
          flex-row items-center justify-between px-3 py-2
          ${isToday ? "bg-primary" : typeColors.bg}
        `}
      >
        <View className="flex-row items-center">
          <Text
            className={`
              text-sm font-medium
              ${isToday ? "text-white" : typeColors.text}
            `}
          >
            {dayName}
          </Text>
          <Text
            className={`
              text-lg font-bold ml-2
              ${isToday ? "text-white" : typeColors.text}
            `}
          >
            {dayNumber}
          </Text>
        </View>

        {isToday && (
          <View className="bg-white/20 px-2 py-0.5 rounded-full">
            <Text className="text-white text-xs font-medium">Today</Text>
          </View>
        )}
      </View>

      {/* Workout content */}
      <View className="px-3 py-3 bg-surface">
        {workout ? (
          <>
            <View className="flex-row items-center justify-between mb-1">
              <Text className="text-base font-semibold text-text flex-1" numberOfLines={1}>
                {workout.title}
              </Text>
              {statusIcon && (
                <Ionicons
                  name={statusIcon.name}
                  size={18}
                  color={statusIcon.color}
                />
              )}
            </View>

            <View className="flex-row items-center mt-1">
              <View className={`px-2 py-0.5 rounded-full ${typeColors.bg} mr-2`}>
                <Text className={`text-xs font-medium capitalize ${typeColors.text}`}>
                  {workout.type}
                </Text>
              </View>

              {workout.type !== "rest" && (
                <View className="flex-row items-center">
                  {workout.totalDistanceKm > 0 && (
                    <View className="flex-row items-center mr-3">
                      <Ionicons name="navigate-outline" size={14} color="#6B7280" />
                      <Text className="text-sm text-textSecondary ml-1">
                        {formatDistance(workout.totalDistanceKm)}
                      </Text>
                    </View>
                  )}
                  {workout.totalDurationMinutes > 0 && (
                    <View className="flex-row items-center">
                      <Ionicons name="time-outline" size={14} color="#6B7280" />
                      <Text className="text-sm text-textSecondary ml-1">
                        {formatDuration(workout.totalDurationMinutes)}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          </>
        ) : (
          <View className="py-2">
            <Text className="text-sm text-gray-400 text-center">No workout</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}
