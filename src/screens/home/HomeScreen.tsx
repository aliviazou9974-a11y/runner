// src/screens/home/HomeScreen.tsx
import React from "react";
import { View, Text, SafeAreaView } from "react-native";

export default function HomeScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 items-center justify-center p-4">
        <Text className="text-2xl font-bold text-text">Weekly Plan</Text>
        <Text className="text-textSecondary mt-2">Coming soon...</Text>
      </View>
    </SafeAreaView>
  );
}
