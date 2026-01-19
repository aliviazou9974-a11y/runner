// src/screens/workout/WorkoutDetailScreen.tsx
import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { RootStackParamList } from "../../navigation/types";
import { usePlanStore } from "../../stores/planStore";
import { useWorkoutStore } from "../../stores/workoutStore";
import { PlannedWorkout, CompletedWorkout, WorkoutStatus } from "../../types";
import { formatPace, formatTime } from "../../utils/paceCalculator";
import WorkoutHeader from "../../components/workout/WorkoutHeader";
import SegmentCard from "../../components/workout/SegmentCard";

type Props = NativeStackScreenProps<RootStackParamList, "WorkoutDetail">;

export default function WorkoutDetailScreen({ route, navigation }: Props) {
  const { workoutId, date } = route.params;
  const { workouts, isLoading: planLoading, loadPlan, updateWorkout } = usePlanStore();
  const { completedWorkouts, loadCompletedWorkouts } = useWorkoutStore();
  const [workout, setWorkout] = useState<PlannedWorkout | null>(null);
  const [linkedCompletedWorkout, setLinkedCompletedWorkout] = useState<CompletedWorkout | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    loadPlan();
    loadCompletedWorkouts();
  }, []);

  useEffect(() => {
    // Find workout in the flat workouts array
    const found = workouts.find((w) => w.id === workoutId);
    if (found) {
      setWorkout(found);
    }
  }, [workouts, workoutId]);

  useEffect(() => {
    // Find linked completed workout
    const linked = completedWorkouts.find(
      (cw) => cw.linkedPlannedWorkoutId === workoutId
    );
    setLinkedCompletedWorkout(linked || null);
  }, [completedWorkouts, workoutId]);

  const handleStatusUpdate = useCallback(
    async (status: WorkoutStatus) => {
      if (!workout) return;

      const actionText = status === "completed" ? "complete" : "skip";

      Alert.alert(
        `${status === "completed" ? "Complete" : "Skip"} Workout`,
        `Are you sure you want to ${actionText} this workout?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Confirm",
            onPress: async () => {
              setIsUpdating(true);
              try {
                await updateWorkout({ ...workout, status });
                setWorkout((prev) => (prev ? { ...prev, status } : null));
              } catch (error) {
                Alert.alert("Error", `Failed to ${actionText} workout. Please try again.`);
              } finally {
                setIsUpdating(false);
              }
            },
          },
        ]
      );
    },
    [workout, updateWorkout]
  );

  const handleEdit = () => {
    Alert.alert(
      "Edit Workout",
      "Workout editing will be available in a future update.",
      [{ text: "OK" }]
    );
  };

  const handleBack = () => {
    navigation.goBack();
  };

  if (planLoading || !workout) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#8B5CF6" />
          <Text className="text-textSecondary mt-4">Loading workout...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isCompleted = workout.status === "completed";
  const isSkipped = workout.status === "skipped";
  const hasStatus = isCompleted || isSkipped;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top", "left", "right"]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        bounces={true}
        alwaysBounceVertical={true}
      >
        <WorkoutHeader workout={workout} onBack={handleBack} />

        {/* Completion Status Banner */}
        {hasStatus && (
          <View
            className={`mx-4 mt-4 p-4 rounded-xl ${
              isCompleted ? "bg-green-500/20" : "bg-gray-500/20"
            }`}
          >
            <View className="flex-row items-center">
              <Ionicons
                name={isCompleted ? "checkmark-circle" : "close-circle"}
                size={24}
                color={isCompleted ? "#22C55E" : "#6B7280"}
              />
              <Text
                className={`ml-2 font-semibold ${
                  isCompleted ? "text-green-500" : "text-gray-500"
                }`}
              >
                {isCompleted ? "Workout Completed" : "Workout Skipped"}
              </Text>
            </View>

            {/* Show actual workout data if available */}
            {linkedCompletedWorkout && (
              <View className="mt-3 pt-3 border-t border-white/20">
                <Text className="text-xs text-textSecondary uppercase mb-2">
                  Actual Results
                </Text>
                <View className="flex-row">
                  <View className="mr-6">
                    <Text className="text-sm text-textSecondary">Distance</Text>
                    <Text className="text-base font-semibold text-text">
                      {linkedCompletedWorkout.distanceKm.toFixed(1)} km
                    </Text>
                  </View>
                  <View className="mr-6">
                    <Text className="text-sm text-textSecondary">Duration</Text>
                    <Text className="text-base font-semibold text-text">
                      {Math.round(linkedCompletedWorkout.durationMinutes)} min
                    </Text>
                  </View>
                  <View>
                    <Text className="text-sm text-textSecondary">Avg Pace</Text>
                    <Text className="text-base font-semibold text-primary">
                      {formatPace(linkedCompletedWorkout.averagePaceSecondsPerKm)}/km
                    </Text>
                  </View>
                </View>
                {linkedCompletedWorkout.heartRate && (
                  <View className="flex-row mt-2">
                    <View className="mr-6">
                      <Text className="text-sm text-textSecondary">Avg HR</Text>
                      <Text className="text-base font-semibold text-text">
                        {linkedCompletedWorkout.heartRate.average} bpm
                      </Text>
                    </View>
                    <View>
                      <Text className="text-sm text-textSecondary">Max HR</Text>
                      <Text className="text-base font-semibold text-text">
                        {linkedCompletedWorkout.heartRate.max} bpm
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            )}
          </View>
        )}

        {/* Segment Breakdown */}
        {workout.segments.length > 0 && (
          <View className="px-4 mt-6">
            <Text className="text-lg font-semibold text-text mb-3">
              Workout Segments
            </Text>
            {workout.segments.map((segment, index) => (
              <SegmentCard key={segment.id} segment={segment} index={index} />
            ))}
          </View>
        )}

        {/* Empty Segments State */}
        {workout.segments.length === 0 && (
          <View className="px-4 mt-6">
            <View className="bg-surface rounded-xl p-6 items-center">
              <Ionicons name="list-outline" size={48} color="#6B7280" />
              <Text className="text-textSecondary mt-2 text-center">
                No detailed segments for this workout.
              </Text>
            </View>
          </View>
        )}

        {/* Action Buttons */}
        <View className="px-4 mt-6 mb-8">
          {!hasStatus && (
            <>
              <TouchableOpacity
                className="bg-primary rounded-xl p-4 flex-row items-center justify-center mb-3"
                onPress={() => handleStatusUpdate("completed")}
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={24} color="white" />
                    <Text className="text-white font-semibold text-base ml-2">
                      Mark Complete
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <View className="flex-row">
                <TouchableOpacity
                  className="flex-1 bg-surface border border-border rounded-xl p-4 flex-row items-center justify-center mr-2"
                  onPress={() => handleStatusUpdate("skipped")}
                  disabled={isUpdating}
                >
                  <Ionicons name="close-circle-outline" size={22} color="#6B7280" />
                  <Text className="text-textSecondary font-semibold ml-2">
                    Skip
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  className="flex-1 bg-surface border border-border rounded-xl p-4 flex-row items-center justify-center ml-2"
                  onPress={handleEdit}
                  disabled={isUpdating}
                >
                  <Ionicons name="create-outline" size={22} color="#6B7280" />
                  <Text className="text-textSecondary font-semibold ml-2">
                    Edit
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          {hasStatus && (
            <TouchableOpacity
              className="bg-surface border border-border rounded-xl p-4 flex-row items-center justify-center"
              onPress={handleEdit}
              disabled={isUpdating}
            >
              <Ionicons name="create-outline" size={22} color="#6B7280" />
              <Text className="text-textSecondary font-semibold ml-2">
                Edit Workout
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
