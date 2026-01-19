// src/screens/settings/SettingsScreen.tsx
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useUserStore } from "../../stores/userStore";
import { usePlanStore } from "../../stores/planStore";
import { generateTrainingPlan } from "../../services/planGenerator";

const APP_VERSION = "1.0.0";

const DAYS_OF_WEEK = [
  { id: 0, name: "Sun" },
  { id: 1, name: "Mon" },
  { id: 2, name: "Tue" },
  { id: 3, name: "Wed" },
  { id: 4, name: "Thu" },
  { id: 5, name: "Fri" },
  { id: 6, name: "Sat" },
];

interface SectionCardProps {
  title: string;
  children: React.ReactNode;
}

function SectionCard({ title, children }: SectionCardProps) {
  return (
    <View className="bg-surface rounded-2xl p-4 mb-4">
      <Text className="text-lg font-semibold text-text mb-4">{title}</Text>
      {children}
    </View>
  );
}

interface SettingRowProps {
  label: string;
  children: React.ReactNode;
}

function SettingRow({ label, children }: SettingRowProps) {
  return (
    <View className="mb-4">
      <Text className="text-sm text-textSecondary mb-2">{label}</Text>
      {children}
    </View>
  );
}

export default function SettingsScreen() {
  const { profile, saveProfile, setGeminiApiKey, loadProfile } = useUserStore();
  const { savePlan } = usePlanStore();

  // Profile editing state
  const [marathonDate, setMarathonDate] = useState("");
  const [targetHours, setTargetHours] = useState("");
  const [targetMinutes, setTargetMinutes] = useState("");
  const [targetSeconds, setTargetSeconds] = useState("");
  const [selectedDays, setSelectedDays] = useState<number[]>([]);

  // API key state
  const [apiKey, setApiKey] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);

  // Loading states
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingApiKey, setIsSavingApiKey] = useState(false);
  const [isResettingPlan, setIsResettingPlan] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  // Load profile data into form
  useEffect(() => {
    if (profile) {
      setMarathonDate(profile.marathonDate || "");
      setSelectedDays(profile.preferredTrainingDays || []);

      // Convert seconds to hours, minutes, seconds
      if (profile.targetTimeSeconds) {
        const hours = Math.floor(profile.targetTimeSeconds / 3600);
        const minutes = Math.floor((profile.targetTimeSeconds % 3600) / 60);
        const seconds = profile.targetTimeSeconds % 60;
        setTargetHours(hours.toString());
        setTargetMinutes(minutes.toString());
        setTargetSeconds(seconds.toString());
      }

      // Load API key if exists
      if (profile.geminiApiKey) {
        setApiKey(profile.geminiApiKey);
      }
    }
  }, [profile]);

  const getTargetTimeSeconds = useCallback(() => {
    const hours = parseInt(targetHours) || 0;
    const minutes = parseInt(targetMinutes) || 0;
    const seconds = parseInt(targetSeconds) || 0;
    return hours * 3600 + minutes * 60 + seconds;
  }, [targetHours, targetMinutes, targetSeconds]);

  const formatTargetTimeDisplay = useCallback(() => {
    const h = targetHours.padStart(2, "0") || "00";
    const m = targetMinutes.padStart(2, "0") || "00";
    const s = targetSeconds.padStart(2, "0") || "00";
    return `${h}:${m}:${s}`;
  }, [targetHours, targetMinutes, targetSeconds]);

  const toggleDay = (dayId: number) => {
    setSelectedDays((prev) =>
      prev.includes(dayId)
        ? prev.filter((d) => d !== dayId)
        : [...prev, dayId].sort((a, b) => a - b)
    );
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
      Alert.alert(
        "Error",
        "Target time seems too fast. Please enter a realistic marathon time."
      );
      return false;
    }
    if (totalSeconds > 28800) {
      Alert.alert(
        "Error",
        "Target time seems too slow. Please enter a realistic marathon time."
      );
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

  const handleSaveProfile = async () => {
    if (!validateMarathonDate() || !validateTargetTime() || !validateTrainingDays()) {
      return;
    }

    setIsSavingProfile(true);
    try {
      await saveProfile({
        marathonDate,
        targetTimeSeconds: getTargetTimeSeconds(),
        preferredTrainingDays: selectedDays,
      });
      Alert.alert("Success", "Profile settings saved successfully");
    } catch (error) {
      console.error("Error saving profile:", error);
      Alert.alert("Error", "Failed to save profile settings");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSaveApiKey = async () => {
    if (!apiKey.trim()) {
      Alert.alert("Error", "Please enter an API key");
      return;
    }

    setIsSavingApiKey(true);
    try {
      await setGeminiApiKey(apiKey.trim());
      Alert.alert("Success", "Gemini API key saved successfully");
      setShowApiKey(false);
    } catch (error) {
      console.error("Error saving API key:", error);
      Alert.alert("Error", "Failed to save API key");
    } finally {
      setIsSavingApiKey(false);
    }
  };

  const handleSyncHealthKit = async () => {
    setIsSyncing(true);
    try {
      // Placeholder for HealthKit sync
      await new Promise((resolve) => setTimeout(resolve, 1000));
      Alert.alert("HealthKit Sync", "HealthKit sync is not yet implemented");
    } catch (error) {
      Alert.alert("Error", "Failed to sync with HealthKit");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleResetTrainingPlan = () => {
    Alert.alert(
      "Reset Training Plan",
      "Are you sure you want to reset your training plan? This will generate a new plan based on your current settings. All existing workouts and their statuses will be replaced.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Reset",
          style: "destructive",
          onPress: confirmResetPlan,
        },
      ]
    );
  };

  const confirmResetPlan = async () => {
    if (!profile) {
      Alert.alert("Error", "No profile found. Please complete onboarding first.");
      return;
    }

    setIsResettingPlan(true);
    try {
      const plan = generateTrainingPlan({
        marathonDate: profile.marathonDate,
        targetTimeSeconds: profile.targetTimeSeconds,
        currentWeeklyDistanceKm: 20,
        preferredTrainingDays: profile.preferredTrainingDays,
        runsPerWeek: profile.runsPerWeek ?? 4,
      });

      await savePlan(plan);
      Alert.alert("Success", "Training plan has been reset successfully");
    } catch (error) {
      console.error("Error resetting plan:", error);
      Alert.alert("Error", "Failed to reset training plan");
    } finally {
      setIsResettingPlan(false);
    }
  };

  const handleExportData = () => {
    Alert.alert("Export Data", "Data export is not yet implemented");
  };

  const maskedApiKey = apiKey
    ? showApiKey
      ? apiKey
      : apiKey.slice(0, 4) + "****" + apiKey.slice(-4)
    : "";

  if (!profile) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center p-4">
          <Text className="text-2xl font-bold text-text">Settings</Text>
          <Text className="text-textSecondary mt-2">
            Complete onboarding to access settings
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
          showsVerticalScrollIndicator={true}
          keyboardShouldPersistTaps="handled"
          bounces={true}
          alwaysBounceVertical={true}
        >
        {/* Header */}
        <Text className="text-2xl font-bold text-text mb-6">Settings</Text>

        {/* Profile Section */}
        <SectionCard title="Profile">
          {/* Marathon Date */}
          <SettingRow label="Marathon Date (YYYY-MM-DD)">
            <TextInput
              className="bg-background border border-border rounded-xl px-4 py-3 text-text"
              placeholder="2025-06-01"
              placeholderTextColor="#888"
              value={marathonDate}
              onChangeText={setMarathonDate}
              keyboardType="numbers-and-punctuation"
              autoCapitalize="none"
            />
          </SettingRow>

          {/* Target Time */}
          <SettingRow label="Target Time (HH:MM:SS)">
            <View className="flex-row items-center">
              <View className="flex-1">
                <TextInput
                  className="bg-background border border-border rounded-xl px-4 py-3 text-text text-center"
                  placeholder="04"
                  placeholderTextColor="#888"
                  value={targetHours}
                  onChangeText={(text) =>
                    setTargetHours(text.replace(/[^0-9]/g, "").slice(0, 2))
                  }
                  keyboardType="number-pad"
                  maxLength={2}
                />
                <Text className="text-xs text-textSecondary text-center mt-1">Hours</Text>
              </View>
              <Text className="text-xl text-text font-bold mx-2">:</Text>
              <View className="flex-1">
                <TextInput
                  className="bg-background border border-border rounded-xl px-4 py-3 text-text text-center"
                  placeholder="00"
                  placeholderTextColor="#888"
                  value={targetMinutes}
                  onChangeText={(text) =>
                    setTargetMinutes(text.replace(/[^0-9]/g, "").slice(0, 2))
                  }
                  keyboardType="number-pad"
                  maxLength={2}
                />
                <Text className="text-xs text-textSecondary text-center mt-1">Min</Text>
              </View>
              <Text className="text-xl text-text font-bold mx-2">:</Text>
              <View className="flex-1">
                <TextInput
                  className="bg-background border border-border rounded-xl px-4 py-3 text-text text-center"
                  placeholder="00"
                  placeholderTextColor="#888"
                  value={targetSeconds}
                  onChangeText={(text) =>
                    setTargetSeconds(text.replace(/[^0-9]/g, "").slice(0, 2))
                  }
                  keyboardType="number-pad"
                  maxLength={2}
                />
                <Text className="text-xs text-textSecondary text-center mt-1">Sec</Text>
              </View>
            </View>
          </SettingRow>

          {/* Training Days */}
          <SettingRow label="Training Days">
            <View className="flex-row flex-wrap">
              {DAYS_OF_WEEK.map((day) => (
                <TouchableOpacity
                  key={day.id}
                  onPress={() => toggleDay(day.id)}
                  className={`w-11 h-11 m-1 rounded-lg items-center justify-center ${
                    selectedDays.includes(day.id)
                      ? "bg-primary"
                      : "bg-background border border-border"
                  }`}
                >
                  <Text
                    className={`font-medium text-sm ${
                      selectedDays.includes(day.id) ? "text-white" : "text-text"
                    }`}
                  >
                    {day.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text className="text-xs text-textSecondary mt-2">
              {selectedDays.length} days selected
            </Text>
          </SettingRow>

          {/* Save Profile Button */}
          <TouchableOpacity
            onPress={handleSaveProfile}
            disabled={isSavingProfile}
            className={`py-3 rounded-xl items-center ${
              isSavingProfile ? "bg-primary/50" : "bg-primary"
            }`}
          >
            {isSavingProfile ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white font-semibold">Save Profile</Text>
            )}
          </TouchableOpacity>
        </SectionCard>

        {/* API Settings Section */}
        <SectionCard title="API Settings">
          <SettingRow label="Gemini API Key">
            <View className="flex-row items-center">
              <TextInput
                className="flex-1 bg-background border border-border rounded-xl px-4 py-3 text-text"
                placeholder="Enter your Gemini API key"
                placeholderTextColor="#888"
                value={showApiKey ? apiKey : maskedApiKey}
                onChangeText={setApiKey}
                secureTextEntry={!showApiKey}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity
                onPress={() => setShowApiKey(!showApiKey)}
                className="ml-2 p-3 bg-background border border-border rounded-xl"
              >
                <Text className="text-text text-sm">
                  {showApiKey ? "Hide" : "Show"}
                </Text>
              </TouchableOpacity>
            </View>
            <Text className="text-xs text-textSecondary mt-2">
              Required for AI-powered training adjustments
            </Text>
          </SettingRow>

          <TouchableOpacity
            onPress={handleSaveApiKey}
            disabled={isSavingApiKey}
            className={`py-3 rounded-xl items-center ${
              isSavingApiKey ? "bg-primary/50" : "bg-primary"
            }`}
          >
            {isSavingApiKey ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white font-semibold">Save API Key</Text>
            )}
          </TouchableOpacity>
        </SectionCard>

        {/* Data Section */}
        <SectionCard title="Data">
          {/* Sync with HealthKit */}
          <TouchableOpacity
            onPress={handleSyncHealthKit}
            disabled={isSyncing}
            className="flex-row items-center justify-between py-3 border-b border-border"
          >
            <View>
              <Text className="text-text font-medium">Sync with HealthKit</Text>
              <Text className="text-xs text-textSecondary">
                Import workouts from Apple Health
              </Text>
            </View>
            {isSyncing ? (
              <ActivityIndicator color="#FF6B35" />
            ) : (
              <Text className="text-primary font-medium">Sync</Text>
            )}
          </TouchableOpacity>

          {/* Reset Training Plan */}
          <TouchableOpacity
            onPress={handleResetTrainingPlan}
            disabled={isResettingPlan}
            className="flex-row items-center justify-between py-3 border-b border-border"
          >
            <View>
              <Text className="text-text font-medium">Reset Training Plan</Text>
              <Text className="text-xs text-textSecondary">
                Generate a new plan from scratch
              </Text>
            </View>
            {isResettingPlan ? (
              <ActivityIndicator color="#FF6B35" />
            ) : (
              <Text className="text-red-500 font-medium">Reset</Text>
            )}
          </TouchableOpacity>

          {/* Export Data */}
          <TouchableOpacity
            onPress={handleExportData}
            className="flex-row items-center justify-between py-3"
          >
            <View>
              <Text className="text-text font-medium">Export Data</Text>
              <Text className="text-xs text-textSecondary">
                Download your training data
              </Text>
            </View>
            <Text className="text-primary font-medium">Export</Text>
          </TouchableOpacity>
        </SectionCard>

        {/* About Section */}
        <SectionCard title="About">
          {/* App Version */}
          <View className="flex-row items-center justify-between py-3 border-b border-border">
            <Text className="text-text font-medium">App Version</Text>
            <Text className="text-textSecondary">{APP_VERSION}</Text>
          </View>

          {/* Privacy Policy */}
          <TouchableOpacity
            onPress={() => Alert.alert("Privacy Policy", "Link not yet implemented")}
            className="flex-row items-center justify-between py-3 border-b border-border"
          >
            <Text className="text-text font-medium">Privacy Policy</Text>
            <Text className="text-primary font-medium">View</Text>
          </TouchableOpacity>

          {/* Terms of Service */}
          <TouchableOpacity
            onPress={() => Alert.alert("Terms of Service", "Link not yet implemented")}
            className="flex-row items-center justify-between py-3 border-b border-border"
          >
            <Text className="text-text font-medium">Terms of Service</Text>
            <Text className="text-primary font-medium">View</Text>
          </TouchableOpacity>

          {/* Support */}
          <TouchableOpacity
            onPress={() => Alert.alert("Support", "Link not yet implemented")}
            className="flex-row items-center justify-between py-3"
          >
            <Text className="text-text font-medium">Support</Text>
            <Text className="text-primary font-medium">Contact</Text>
          </TouchableOpacity>
        </SectionCard>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>
  );
}
