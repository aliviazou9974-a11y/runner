// src/navigation/types.ts
import { NavigatorScreenParams } from "@react-navigation/native";

export type RootStackParamList = {
  Onboarding: undefined;
  MainTabs: NavigatorScreenParams<TabParamList>;
  WorkoutDetail: { workoutId: string; date: string };
  StrengthWorkout: { templateKey?: "lower" | "core" | "full" };
  Assistant: undefined;
};

export type TabParamList = {
  Home: undefined;
  Dashboard: undefined;
  Settings: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
