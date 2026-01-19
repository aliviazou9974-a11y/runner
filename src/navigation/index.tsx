// src/navigation/index.tsx
import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { RootStackParamList } from "./types";
import { useUserStore } from "../stores/userStore";
import TabNavigator from "./TabNavigator";
import OnboardingScreen from "../screens/onboarding/OnboardingScreen";
import WorkoutDetailScreen from "../screens/workout/WorkoutDetailScreen";
import StrengthWorkoutScreen from "../screens/workout/StrengthWorkoutScreen";
import AssistantScreen from "../screens/assistant/AssistantScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function Navigation() {
  const { profile, isLoading } = useUserStore();

  if (isLoading) {
    return null; // Or loading screen
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
        }}
      >
        {!profile?.onboardingCompleted ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={TabNavigator} />
            <Stack.Screen
              name="WorkoutDetail"
              component={WorkoutDetailScreen}
              options={{
                headerShown: true,
                headerTitle: "Workout",
                headerBackTitle: "Back",
              }}
            />
            <Stack.Screen
              name="StrengthWorkout"
              component={StrengthWorkoutScreen}
              options={{
                headerShown: true,
                headerTitle: "Strength Training",
                headerBackTitle: "Back",
              }}
            />
            <Stack.Screen
              name="Assistant"
              component={AssistantScreen}
              options={{
                presentation: "modal",
                headerShown: true,
                headerTitle: "AI Assistant",
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
