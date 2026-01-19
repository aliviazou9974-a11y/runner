// src/components/workout/ExerciseCard.tsx
import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ExerciseDefinition } from "../../constants/exercises";

interface ExerciseCardProps {
  exercise: ExerciseDefinition;
  index: number;
  isCompleted: boolean;
  onToggleComplete: () => void;
}

export default function ExerciseCard({
  exercise,
  index,
  isCompleted,
  onToggleComplete,
}: ExerciseCardProps) {
  const formatRepsOrDuration = () => {
    if (exercise.isTimeBased && exercise.durationSeconds) {
      return `${exercise.durationSeconds}s hold`;
    }
    return `${exercise.recommendedReps} reps`;
  };

  return (
    <View
      className={`bg-surface rounded-xl p-4 mb-3 border ${
        isCompleted ? "border-green-500 bg-green-500/10" : "border-border"
      }`}
    >
      {/* Header Row */}
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center flex-1">
          <View
            className={`w-8 h-8 rounded-full items-center justify-center mr-3 ${
              isCompleted ? "bg-green-500" : "bg-background"
            }`}
          >
            {isCompleted ? (
              <Ionicons name="checkmark" size={18} color="white" />
            ) : (
              <Text className="text-sm font-semibold text-textSecondary">
                {index + 1}
              </Text>
            )}
          </View>
          <View className="flex-1">
            <Text
              className={`text-base font-semibold ${
                isCompleted ? "text-green-500" : "text-text"
              }`}
            >
              {exercise.name}
            </Text>
          </View>
        </View>
      </View>

      {/* Description */}
      <Text className="text-sm text-textSecondary mb-3 leading-5">
        {exercise.description}
      </Text>

      {/* Muscle Groups */}
      <View className="flex-row flex-wrap mb-3">
        {exercise.muscleGroups.map((muscle, idx) => (
          <View
            key={idx}
            className="bg-primary/20 px-2 py-1 rounded-full mr-2 mb-1"
          >
            <Text className="text-xs text-primary font-medium">{muscle}</Text>
          </View>
        ))}
      </View>

      {/* Sets and Reps */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row">
          <View className="mr-6">
            <Text className="text-xs text-textSecondary uppercase mb-1">
              Sets
            </Text>
            <Text className="text-base font-semibold text-text">
              {exercise.recommendedSets}
            </Text>
          </View>
          <View>
            <Text className="text-xs text-textSecondary uppercase mb-1">
              {exercise.isTimeBased ? "Duration" : "Reps"}
            </Text>
            <Text className="text-base font-semibold text-text">
              {formatRepsOrDuration()}
            </Text>
          </View>
        </View>

        {/* Complete Button */}
        <TouchableOpacity
          onPress={onToggleComplete}
          className={`px-4 py-2 rounded-lg flex-row items-center ${
            isCompleted ? "bg-green-500" : "bg-primary"
          }`}
        >
          <Ionicons
            name={isCompleted ? "checkmark-circle" : "checkmark-circle-outline"}
            size={18}
            color="white"
          />
          <Text className="text-white font-semibold ml-1 text-sm">
            {isCompleted ? "Done" : "Complete"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
