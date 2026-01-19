// App.tsx
import "./global.css";
import React, { useEffect, useState } from "react";
import { View, Text } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Navigation from "./src/navigation";
import { initDatabase } from "./src/services/database";
import { useUserStore } from "./src/stores/userStore";
import { usePlanStore } from "./src/stores/planStore";
import { useWorkoutStore } from "./src/stores/workoutStore";

function AppContent() {
  const [dbReady, setDbReady] = useState(false);
  const loadProfile = useUserStore((state) => state.loadProfile);
  const loadPlan = usePlanStore((state) => state.loadPlan);
  const loadCompletedWorkouts = useWorkoutStore((state) => state.loadCompletedWorkouts);

  useEffect(() => {
    async function init() {
      await initDatabase();
      await loadProfile();
      await loadPlan();
      await loadCompletedWorkouts();
      setDbReady(true);
    }
    init();
  }, []);

  if (!dbReady) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <Text className="text-text">Loading...</Text>
      </View>
    );
  }

  return <Navigation />;
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppContent />
    </GestureHandlerRootView>
  );
}
