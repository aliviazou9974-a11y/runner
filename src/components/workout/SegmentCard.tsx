// src/components/workout/SegmentCard.tsx
import React from "react";
import { View, Text } from "react-native";
import { WorkoutSegment } from "../../types";
import { formatPace } from "../../utils/paceCalculator";

interface SegmentCardProps {
  segment: WorkoutSegment;
  index: number;
}

const segmentTypeColors: Record<WorkoutSegment["type"], string> = {
  warmup: "bg-amber-500",
  main: "bg-primary",
  cooldown: "bg-blue-500",
  recovery: "bg-green-500",
  interval: "bg-red-500",
};

const segmentTypeLabels: Record<WorkoutSegment["type"], string> = {
  warmup: "Warm Up",
  main: "Main",
  cooldown: "Cool Down",
  recovery: "Recovery",
  interval: "Interval",
};

export default function SegmentCard({ segment, index }: SegmentCardProps) {
  const formatDistance = (km: number) => {
    if (km < 1) {
      return `${Math.round(km * 1000)}m`;
    }
    return `${km.toFixed(1)}km`;
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 1) {
      return `${Math.round(minutes * 60)}s`;
    }
    if (minutes < 60) {
      return `${Math.round(minutes)} min`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hours}h ${mins}m`;
  };

  return (
    <View className="bg-surface rounded-xl p-4 mb-3 border border-border">
      <View className="flex-row items-center mb-2">
        <View className="w-8 h-8 rounded-full bg-background items-center justify-center mr-3">
          <Text className="text-sm font-semibold text-textSecondary">
            {index + 1}
          </Text>
        </View>
        <View
          className={`px-3 py-1 rounded-full ${segmentTypeColors[segment.type]}`}
        >
          <Text className="text-xs font-semibold text-white">
            {segmentTypeLabels[segment.type]}
          </Text>
        </View>
      </View>

      <Text className="text-base text-text mb-3">{segment.description}</Text>

      <View className="flex-row">
        {segment.distanceKm !== undefined && segment.distanceKm > 0 && (
          <View className="mr-6">
            <Text className="text-xs text-textSecondary uppercase mb-1">
              Distance
            </Text>
            <Text className="text-base font-semibold text-text">
              {formatDistance(segment.distanceKm)}
            </Text>
          </View>
        )}

        {segment.durationMinutes !== undefined && segment.durationMinutes > 0 && (
          <View className="mr-6">
            <Text className="text-xs text-textSecondary uppercase mb-1">
              Duration
            </Text>
            <Text className="text-base font-semibold text-text">
              {formatDuration(segment.durationMinutes)}
            </Text>
          </View>
        )}

        {segment.targetPaceSecondsPerKm !== undefined &&
          segment.targetPaceSecondsPerKm > 0 && (
            <View>
              <Text className="text-xs text-textSecondary uppercase mb-1">
                Target Pace
              </Text>
              <Text className="text-base font-semibold text-primary">
                {formatPace(segment.targetPaceSecondsPerKm)}/km
              </Text>
            </View>
          )}
      </View>
    </View>
  );
}
