// src/screens/workout/WorkoutDetailScreen.tsx
import React from "react";
import { View, Text, SafeAreaView } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<RootStackParamList, "WorkoutDetail">;

export default function WorkoutDetailScreen({ route }: Props) {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 items-center justify-center p-4">
        <Text className="text-2xl font-bold text-text">Workout Detail</Text>
        <Text className="text-textSecondary mt-2">
          Workout ID: {route.params.workoutId}
        </Text>
      </View>
    </SafeAreaView>
  );
}
