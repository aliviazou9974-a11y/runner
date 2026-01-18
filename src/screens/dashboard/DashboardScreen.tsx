// src/screens/dashboard/DashboardScreen.tsx
import React from "react";
import { View, Text, SafeAreaView } from "react-native";

export default function DashboardScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 items-center justify-center p-4">
        <Text className="text-2xl font-bold text-text">Dashboard</Text>
        <Text className="text-textSecondary mt-2">Coming soon...</Text>
      </View>
    </SafeAreaView>
  );
}
