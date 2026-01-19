// src/screens/workout/StrengthWorkoutScreen.tsx
import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { RootStackParamList } from "../../navigation/types";
import {
  RUNNER_EXERCISES,
  STRENGTH_WORKOUT_TEMPLATES,
  getExercisesForTemplate,
  ExerciseDefinition,
} from "../../constants/exercises";
import ExerciseCard from "../../components/workout/ExerciseCard";

type Props = NativeStackScreenProps<RootStackParamList, "StrengthWorkout">;

export default function StrengthWorkoutScreen({ route, navigation }: Props) {
  const { templateKey } = route.params || { templateKey: "full" };

  const template = STRENGTH_WORKOUT_TEMPLATES[templateKey as keyof typeof STRENGTH_WORKOUT_TEMPLATES] || STRENGTH_WORKOUT_TEMPLATES.full;
  const exercises = useMemo(
    () => getExercisesForTemplate(templateKey as keyof typeof STRENGTH_WORKOUT_TEMPLATES) || getExercisesForTemplate("full"),
    [templateKey]
  );

  const [completedExercises, setCompletedExercises] = useState<Set<string>>(
    new Set()
  );

  const handleToggleComplete = useCallback((exerciseId: string) => {
    setCompletedExercises((prev) => {
      const next = new Set(prev);
      if (next.has(exerciseId)) {
        next.delete(exerciseId);
      } else {
        next.add(exerciseId);
      }
      return next;
    });
  }, []);

  const handleFinishWorkout = useCallback(() => {
    const completedCount = completedExercises.size;
    const totalCount = exercises.length;

    if (completedCount < totalCount) {
      Alert.alert(
        "Incomplete Workout",
        `You've completed ${completedCount} of ${totalCount} exercises. Are you sure you want to finish?`,
        [
          { text: "Continue Workout", style: "cancel" },
          {
            text: "Finish Anyway",
            onPress: () => {
              Alert.alert(
                "Workout Complete!",
                `Great job! You completed ${completedCount} exercises.`,
                [{ text: "OK", onPress: () => navigation.goBack() }]
              );
            },
          },
        ]
      );
    } else {
      Alert.alert(
        "Workout Complete!",
        "Excellent work! You completed all exercises.",
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
    }
  }, [completedExercises, exercises.length, navigation]);

  const progressPercentage = useMemo(() => {
    return Math.round((completedExercises.size / exercises.length) * 100);
  }, [completedExercises.size, exercises.length]);

  const focusLabel = useMemo(() => {
    switch (template.focus) {
      case "lower":
        return "Lower Body";
      case "core":
        return "Core Stability";
      case "full":
        return "Full Body";
      default:
        return "Strength";
    }
  }, [template.focus]);

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="px-4 pt-4 pb-2">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-2xl font-bold text-text">{template.title}</Text>
            <View className="flex-row items-center mt-1">
              <View className="bg-primary/20 px-2 py-1 rounded-full mr-2">
                <Text className="text-xs text-primary font-medium">
                  {focusLabel}
                </Text>
              </View>
              <Text className="text-sm text-textSecondary">
                {exercises.length} exercises
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Progress Bar */}
      <View className="px-4 py-3">
        <View className="flex-row items-center justify-between mb-2">
          <Text className="text-sm font-semibold text-text">Progress</Text>
          <Text className="text-sm text-textSecondary">
            {completedExercises.size} / {exercises.length} completed
          </Text>
        </View>
        <View className="h-3 bg-surface rounded-full overflow-hidden border border-border">
          <View
            className="h-full bg-primary rounded-full"
            style={{ width: `${progressPercentage}%` }}
          />
        </View>
        <Text className="text-xs text-textSecondary mt-1 text-right">
          {progressPercentage}%
        </Text>
      </View>

      {/* Exercise List */}
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pb-4"
        showsVerticalScrollIndicator={false}
      >
        {exercises.map((exercise, index) => (
          <ExerciseCard
            key={exercise.id}
            exercise={exercise}
            index={index}
            isCompleted={completedExercises.has(exercise.id)}
            onToggleComplete={() => handleToggleComplete(exercise.id)}
          />
        ))}
      </ScrollView>

      {/* Finish Workout Button */}
      <View className="px-4 py-4 bg-background border-t border-border">
        <TouchableOpacity
          className={`rounded-xl p-4 flex-row items-center justify-center ${
            completedExercises.size === exercises.length
              ? "bg-green-500"
              : "bg-primary"
          }`}
          onPress={handleFinishWorkout}
        >
          <Ionicons
            name={
              completedExercises.size === exercises.length
                ? "trophy"
                : "flag-outline"
            }
            size={24}
            color="white"
          />
          <Text className="text-white font-semibold text-base ml-2">
            {completedExercises.size === exercises.length
              ? "Complete Workout"
              : "Finish Workout"}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
