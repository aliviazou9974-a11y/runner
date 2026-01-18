// src/screens/onboarding/OnboardingScreen.tsx
import React, { useState } from "react";
import {
  View,
  Text,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from "react-native";
import { useUserStore } from "../../stores/userStore";
import { usePlanStore } from "../../stores/planStore";
import { generateTrainingPlan } from "../../services/planGenerator";

type Step = "welcome" | "marathon-date" | "target-time" | "training-days" | "complete";

const DAYS_OF_WEEK = [
  { id: 0, name: "Sun" },
  { id: 1, name: "Mon" },
  { id: 2, name: "Tue" },
  { id: 3, name: "Wed" },
  { id: 4, name: "Thu" },
  { id: 5, name: "Fri" },
  { id: 6, name: "Sat" },
];

export default function OnboardingScreen() {
  const { saveProfile } = useUserStore();
  const { savePlan } = usePlanStore();

  const [currentStep, setCurrentStep] = useState<Step>("welcome");
  const [marathonDate, setMarathonDate] = useState("");
  const [targetHours, setTargetHours] = useState("");
  const [targetMinutes, setTargetMinutes] = useState("");
  const [targetSeconds, setTargetSeconds] = useState("");
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5, 6]); // Default: Mon-Sat
  const [isLoading, setIsLoading] = useState(false);

  const getTargetTimeSeconds = () => {
    const hours = parseInt(targetHours) || 0;
    const minutes = parseInt(targetMinutes) || 0;
    const seconds = parseInt(targetSeconds) || 0;
    return hours * 3600 + minutes * 60 + seconds;
  };

  const formatTargetTime = () => {
    const hours = targetHours.padStart(2, "0") || "00";
    const minutes = targetMinutes.padStart(2, "0") || "00";
    const seconds = targetSeconds.padStart(2, "0") || "00";
    return `${hours}:${minutes}:${seconds}`;
  };

  const toggleDay = (dayId: number) => {
    setSelectedDays((prev) =>
      prev.includes(dayId)
        ? prev.filter((d) => d !== dayId)
        : [...prev, dayId].sort((a, b) => a - b)
    );
  };

  const goToNextStep = () => {
    const steps: Step[] = ["welcome", "marathon-date", "target-time", "training-days", "complete"];
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex < steps.length - 1) {
      setCurrentStep(steps[currentIndex + 1]);
    }
  };

  const goToPreviousStep = () => {
    const steps: Step[] = ["welcome", "marathon-date", "target-time", "training-days", "complete"];
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(steps[currentIndex - 1]);
    }
  };

  const validateMarathonDate = () => {
    if (!marathonDate) {
      Alert.alert("Error", "Please enter your marathon date");
      return false;
    }
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(marathonDate)) {
      Alert.alert("Error", "Please enter date in YYYY-MM-DD format");
      return false;
    }
    const date = new Date(marathonDate);
    if (isNaN(date.getTime())) {
      Alert.alert("Error", "Please enter a valid date");
      return false;
    }
    if (date <= new Date()) {
      Alert.alert("Error", "Marathon date must be in the future");
      return false;
    }
    return true;
  };

  const validateTargetTime = () => {
    const totalSeconds = getTargetTimeSeconds();
    if (totalSeconds < 7200) {
      // Less than 2 hours
      Alert.alert("Error", "Target time seems too fast. Please enter a realistic marathon time.");
      return false;
    }
    if (totalSeconds > 28800) {
      // More than 8 hours
      Alert.alert("Error", "Target time seems too slow. Please enter a realistic marathon time.");
      return false;
    }
    return true;
  };

  const validateTrainingDays = () => {
    if (selectedDays.length < 3) {
      Alert.alert("Error", "Please select at least 3 training days per week");
      return false;
    }
    return true;
  };

  const handleComplete = async () => {
    setIsLoading(true);
    try {
      const targetTimeSeconds = getTargetTimeSeconds();

      // Save user profile
      await saveProfile({
        marathonDate,
        targetTimeSeconds,
        preferredTrainingDays: selectedDays,
        onboardingCompleted: true,
      });

      // Generate initial training plan
      const plan = generateTrainingPlan({
        marathonDate,
        targetTimeSeconds,
        currentWeeklyDistanceKm: 20, // Default starting distance
        preferredTrainingDays: selectedDays,
      });

      // Save the generated plan
      await savePlan(plan);
    } catch (error) {
      console.error("Error completing onboarding:", error);
      Alert.alert("Error", "Failed to complete onboarding. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const renderWelcomeScreen = () => (
    <View className="flex-1 items-center justify-center p-6">
      <Text className="text-4xl font-bold text-text mb-4">Welcome to Runner</Text>
      <Text className="text-lg text-textSecondary text-center mb-2">
        Your personalized marathon training companion
      </Text>
      <Text className="text-base text-textSecondary text-center mb-8">
        Let's set up your training plan in just a few steps.
      </Text>
      <TouchableOpacity
        onPress={goToNextStep}
        className="bg-primary px-10 py-4 rounded-xl"
      >
        <Text className="text-white font-semibold text-lg">Get Started</Text>
      </TouchableOpacity>
    </View>
  );

  const renderMarathonDateScreen = () => (
    <View className="flex-1 p-6">
      <View className="flex-1 justify-center">
        <Text className="text-3xl font-bold text-text mb-2">When is your marathon?</Text>
        <Text className="text-base text-textSecondary mb-8">
          Enter the date of your upcoming marathon so we can build your training plan.
        </Text>
        <Text className="text-sm text-textSecondary mb-2">Marathon Date (YYYY-MM-DD)</Text>
        <TextInput
          className="bg-surface border border-border rounded-xl px-4 py-4 text-text text-lg"
          placeholder="2025-06-01"
          placeholderTextColor="#888"
          value={marathonDate}
          onChangeText={setMarathonDate}
          keyboardType="numbers-and-punctuation"
          autoCapitalize="none"
        />
      </View>
      <View className="flex-row justify-between mt-6">
        <TouchableOpacity
          onPress={goToPreviousStep}
          className="bg-surface border border-border px-8 py-4 rounded-xl"
        >
          <Text className="text-text font-semibold text-lg">Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            if (validateMarathonDate()) {
              goToNextStep();
            }
          }}
          className="bg-primary px-8 py-4 rounded-xl"
        >
          <Text className="text-white font-semibold text-lg">Next</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderTargetTimeScreen = () => (
    <View className="flex-1 p-6">
      <View className="flex-1 justify-center">
        <Text className="text-3xl font-bold text-text mb-2">What's your target time?</Text>
        <Text className="text-base text-textSecondary mb-8">
          Enter your goal marathon finish time. This helps us calculate your training paces.
        </Text>
        <Text className="text-sm text-textSecondary mb-2">Target Time (HH:MM:SS)</Text>
        <View className="flex-row items-center justify-center space-x-2">
          <View className="flex-1">
            <TextInput
              className="bg-surface border border-border rounded-xl px-4 py-4 text-text text-lg text-center"
              placeholder="04"
              placeholderTextColor="#888"
              value={targetHours}
              onChangeText={(text) => setTargetHours(text.replace(/[^0-9]/g, "").slice(0, 2))}
              keyboardType="number-pad"
              maxLength={2}
            />
            <Text className="text-xs text-textSecondary text-center mt-1">Hours</Text>
          </View>
          <Text className="text-2xl text-text font-bold">:</Text>
          <View className="flex-1">
            <TextInput
              className="bg-surface border border-border rounded-xl px-4 py-4 text-text text-lg text-center"
              placeholder="00"
              placeholderTextColor="#888"
              value={targetMinutes}
              onChangeText={(text) => setTargetMinutes(text.replace(/[^0-9]/g, "").slice(0, 2))}
              keyboardType="number-pad"
              maxLength={2}
            />
            <Text className="text-xs text-textSecondary text-center mt-1">Minutes</Text>
          </View>
          <Text className="text-2xl text-text font-bold">:</Text>
          <View className="flex-1">
            <TextInput
              className="bg-surface border border-border rounded-xl px-4 py-4 text-text text-lg text-center"
              placeholder="00"
              placeholderTextColor="#888"
              value={targetSeconds}
              onChangeText={(text) => setTargetSeconds(text.replace(/[^0-9]/g, "").slice(0, 2))}
              keyboardType="number-pad"
              maxLength={2}
            />
            <Text className="text-xs text-textSecondary text-center mt-1">Seconds</Text>
          </View>
        </View>
      </View>
      <View className="flex-row justify-between mt-6">
        <TouchableOpacity
          onPress={goToPreviousStep}
          className="bg-surface border border-border px-8 py-4 rounded-xl"
        >
          <Text className="text-text font-semibold text-lg">Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            if (validateTargetTime()) {
              goToNextStep();
            }
          }}
          className="bg-primary px-8 py-4 rounded-xl"
        >
          <Text className="text-white font-semibold text-lg">Next</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderTrainingDaysScreen = () => (
    <View className="flex-1 p-6">
      <View className="flex-1 justify-center">
        <Text className="text-3xl font-bold text-text mb-2">Training days</Text>
        <Text className="text-base text-textSecondary mb-8">
          Select the days you're available to train. We recommend at least 4-5 days per week.
        </Text>
        <View className="flex-row flex-wrap justify-center">
          {DAYS_OF_WEEK.map((day) => (
            <TouchableOpacity
              key={day.id}
              onPress={() => toggleDay(day.id)}
              className={`w-16 h-16 m-2 rounded-xl items-center justify-center ${
                selectedDays.includes(day.id)
                  ? "bg-primary"
                  : "bg-surface border border-border"
              }`}
            >
              <Text
                className={`font-semibold text-base ${
                  selectedDays.includes(day.id) ? "text-white" : "text-text"
                }`}
              >
                {day.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text className="text-sm text-textSecondary text-center mt-4">
          {selectedDays.length} days selected
        </Text>
      </View>
      <View className="flex-row justify-between mt-6">
        <TouchableOpacity
          onPress={goToPreviousStep}
          className="bg-surface border border-border px-8 py-4 rounded-xl"
        >
          <Text className="text-text font-semibold text-lg">Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            if (validateTrainingDays()) {
              goToNextStep();
            }
          }}
          className="bg-primary px-8 py-4 rounded-xl"
        >
          <Text className="text-white font-semibold text-lg">Next</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderCompleteScreen = () => (
    <ScrollView className="flex-1" contentContainerClassName="p-6">
      <View className="flex-1 justify-center py-8">
        <Text className="text-3xl font-bold text-text mb-2">You're all set!</Text>
        <Text className="text-base text-textSecondary mb-8">
          Here's a summary of your training plan setup:
        </Text>

        <View className="bg-surface rounded-xl p-4 mb-4">
          <Text className="text-sm text-textSecondary mb-1">Marathon Date</Text>
          <Text className="text-xl font-semibold text-text">{marathonDate}</Text>
        </View>

        <View className="bg-surface rounded-xl p-4 mb-4">
          <Text className="text-sm text-textSecondary mb-1">Target Finish Time</Text>
          <Text className="text-xl font-semibold text-text">{formatTargetTime()}</Text>
        </View>

        <View className="bg-surface rounded-xl p-4 mb-4">
          <Text className="text-sm text-textSecondary mb-1">Training Days</Text>
          <Text className="text-xl font-semibold text-text">
            {DAYS_OF_WEEK.filter((d) => selectedDays.includes(d.id))
              .map((d) => d.name)
              .join(", ")}
          </Text>
        </View>

        <Text className="text-sm text-textSecondary text-center mt-4 mb-6">
          We'll generate a personalized training plan based on your goals. You can always adjust
          your settings later.
        </Text>
      </View>

      <View className="flex-row justify-between mt-6">
        <TouchableOpacity
          onPress={goToPreviousStep}
          className="bg-surface border border-border px-8 py-4 rounded-xl"
          disabled={isLoading}
        >
          <Text className="text-text font-semibold text-lg">Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleComplete}
          className={`px-8 py-4 rounded-xl ${isLoading ? "bg-primary/50" : "bg-primary"}`}
          disabled={isLoading}
        >
          <Text className="text-white font-semibold text-lg">
            {isLoading ? "Creating Plan..." : "Start Training"}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case "welcome":
        return renderWelcomeScreen();
      case "marathon-date":
        return renderMarathonDateScreen();
      case "target-time":
        return renderTargetTimeScreen();
      case "training-days":
        return renderTrainingDaysScreen();
      case "complete":
        return renderCompleteScreen();
      default:
        return renderWelcomeScreen();
    }
  };

  const renderProgressIndicator = () => {
    const steps: Step[] = ["welcome", "marathon-date", "target-time", "training-days", "complete"];
    const currentIndex = steps.indexOf(currentStep);

    if (currentStep === "welcome") return null;

    return (
      <View className="flex-row justify-center py-4">
        {steps.slice(1).map((step, index) => (
          <View
            key={step}
            className={`w-2 h-2 rounded-full mx-1 ${
              index < currentIndex
                ? "bg-primary"
                : index === currentIndex - 1
                ? "bg-primary"
                : "bg-border"
            }`}
          />
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      {renderProgressIndicator()}
      {renderCurrentStep()}
    </SafeAreaView>
  );
}
