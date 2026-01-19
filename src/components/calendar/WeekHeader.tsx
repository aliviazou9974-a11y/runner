// src/components/calendar/WeekHeader.tsx
import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { format, startOfWeek, endOfWeek } from "date-fns";
import { Ionicons } from "@expo/vector-icons";

interface WeekHeaderProps {
  currentWeekStart: Date;
  onPreviousWeek: () => void;
  onNextWeek: () => void;
}

export default function WeekHeader({
  currentWeekStart,
  onPreviousWeek,
  onNextWeek,
}: WeekHeaderProps) {
  const weekStart = startOfWeek(currentWeekStart, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 1 });

  const formatWeekRange = () => {
    const startMonth = format(weekStart, "MMM d");
    const endMonth = format(weekEnd, "MMM d");
    const year = format(weekEnd, "yyyy");

    if (format(weekStart, "MMM") === format(weekEnd, "MMM")) {
      return `${format(weekStart, "MMM d")} - ${format(weekEnd, "d")}, ${year}`;
    }
    return `${startMonth} - ${endMonth}, ${year}`;
  };

  return (
    <View className="flex-row items-center justify-between px-4 py-3 bg-surface border-b border-gray-100">
      <TouchableOpacity
        onPress={onPreviousWeek}
        className="p-2 rounded-full active:bg-gray-100"
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="chevron-back" size={24} color="#6B7280" />
      </TouchableOpacity>

      <View className="flex-1 items-center">
        <Text className="text-lg font-semibold text-text">
          {formatWeekRange()}
        </Text>
      </View>

      <TouchableOpacity
        onPress={onNextWeek}
        className="p-2 rounded-full active:bg-gray-100"
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="chevron-forward" size={24} color="#6B7280" />
      </TouchableOpacity>
    </View>
  );
}
