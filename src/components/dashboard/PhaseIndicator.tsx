// src/components/dashboard/PhaseIndicator.tsx
import React from "react";
import { View, Text } from "react-native";
import { TrainingPhase } from "../../types";

interface PhaseIndicatorProps {
  currentPhase: TrainingPhase;
  currentWeek: number;
  totalWeeks: number;
}

const PHASES: { id: TrainingPhase; label: string; color: string }[] = [
  { id: "base", label: "Base", color: "#10B981" },
  { id: "build", label: "Build", color: "#F59E0B" },
  { id: "peak", label: "Peak", color: "#EF4444" },
  { id: "taper", label: "Taper", color: "#8B5CF6" },
];

export default function PhaseIndicator({
  currentPhase,
  currentWeek,
  totalWeeks,
}: PhaseIndicatorProps) {
  const progressPercent = Math.min((currentWeek / totalWeeks) * 100, 100);
  const currentPhaseIndex = PHASES.findIndex((p) => p.id === currentPhase);
  const currentPhaseData = PHASES[currentPhaseIndex] || PHASES[0];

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
        Training Phase
      </Text>

      {/* Phase Pills */}
      <View className="flex-row justify-between mb-4">
        {PHASES.map((phase, index) => {
          const isActive = phase.id === currentPhase;
          const isPast = index < currentPhaseIndex;

          return (
            <View
              key={phase.id}
              className={`flex-1 mx-1 py-2 rounded-lg items-center ${
                isActive ? "opacity-100" : isPast ? "opacity-60" : "opacity-30"
              }`}
              style={{ backgroundColor: isActive || isPast ? phase.color : "#E5E7EB" }}
            >
              <Text
                className={`text-xs font-semibold ${
                  isActive || isPast ? "text-white" : "text-textSecondary"
                }`}
              >
                {phase.label}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Progress Bar */}
      <View className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <View
          className="h-full rounded-full"
          style={{
            width: `${progressPercent}%`,
            backgroundColor: currentPhaseData.color,
          }}
        />
      </View>

      {/* Week Info */}
      <View className="flex-row justify-between mt-3">
        <Text className="text-sm text-textSecondary">
          Week {currentWeek} of {totalWeeks}
        </Text>
        <Text className="text-sm font-semibold" style={{ color: currentPhaseData.color }}>
          {currentPhaseData.label} Phase
        </Text>
      </View>
    </View>
  );
}
