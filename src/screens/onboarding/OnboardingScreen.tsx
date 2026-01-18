// src/screens/onboarding/OnboardingScreen.tsx
import React from "react";
import { View, Text, SafeAreaView, TouchableOpacity } from "react-native";
import { useUserStore } from "../../stores/userStore";

export default function OnboardingScreen() {
  const { saveProfile } = useUserStore();

  const handleComplete = async () => {
    await saveProfile({
      marathonDate: "2025-06-01",
      targetTimeSeconds: 4 * 3600, // 4 hours
      preferredTrainingDays: [1, 2, 3, 4, 5, 6],
      onboardingCompleted: true,
    });
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 items-center justify-center p-4">
        <Text className="text-2xl font-bold text-text">Welcome to Runner</Text>
        <Text className="text-textSecondary mt-2 text-center">
          Your personalized marathon training app
        </Text>
        <TouchableOpacity
          onPress={handleComplete}
          className="mt-8 bg-primary px-8 py-4 rounded-xl"
        >
          <Text className="text-white font-semibold text-lg">Get Started</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
