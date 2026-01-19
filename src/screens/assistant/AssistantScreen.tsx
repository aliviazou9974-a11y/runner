// src/screens/assistant/AssistantScreen.tsx
import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  View,
  Text,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useUserStore } from "../../stores/userStore";
import { usePlanStore } from "../../stores/planStore";
import { useWorkoutStore } from "../../stores/workoutStore";
import {
  ChatMessage,
  sendMessage,
  buildContext,
  SUGGESTED_PROMPTS,
} from "../../services/geminiService";
import { getDatabase } from "../../services/database";
import { PlannedWorkout } from "../../types";

export default function AssistantScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [plannedWorkouts, setPlannedWorkouts] = useState<PlannedWorkout[]>([]);
  const flatListRef = useRef<FlatList>(null);

  const { profile } = useUserStore();
  const { plan } = usePlanStore();
  const { completedWorkouts } = useWorkoutStore();

  // Load planned workouts from database
  useEffect(() => {
    async function loadPlannedWorkouts() {
      if (!plan) return;
      try {
        const db = getDatabase();
        const rows = await db.getAllAsync<any>(
          "SELECT * FROM planned_workout WHERE plan_id = ? ORDER BY date ASC",
          [plan.id]
        );
        const workouts: PlannedWorkout[] = rows.map((row) => ({
          id: row.id,
          date: row.date,
          type: row.type,
          title: row.title,
          description: row.description,
          segments: JSON.parse(row.segments),
          totalDistanceKm: row.total_distance_km,
          totalDurationMinutes: row.total_duration_minutes,
          status: row.status,
          aiGenerated: row.ai_generated === 1,
        }));
        setPlannedWorkouts(workouts);
      } catch (error) {
        console.error("Failed to load planned workouts:", error);
      }
    }
    loadPlannedWorkouts();
  }, [plan]);

  const generateMessageId = () => `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const handleSend = useCallback(async () => {
    const trimmedInput = inputText.trim();
    if (!trimmedInput || isLoading) return;

    // Add user message
    const userMessage: ChatMessage = {
      id: generateMessageId(),
      role: "user",
      content: trimmedInput,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText("");
    setIsLoading(true);

    try {
      // Build context from training data
      const context = buildContext(plan, completedWorkouts, profile, plannedWorkouts);

      // Get response from Gemini (or mock)
      const response = await sendMessage(
        trimmedInput,
        context,
        messages,
        profile?.geminiApiKey
      );

      // Add assistant message
      const assistantMessage: ChatMessage = {
        id: generateMessageId(),
        role: "assistant",
        content: response,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      // Add error message
      const errorMessage: ChatMessage = {
        id: generateMessageId(),
        role: "assistant",
        content: "Sorry, I encountered an error. Please try again.",
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [inputText, isLoading, plan, completedWorkouts, profile, plannedWorkouts, messages]);

  const handleSuggestedPrompt = useCallback((prompt: string) => {
    setInputText(prompt);
  }, []);

  const scrollToEnd = useCallback(() => {
    if (flatListRef.current && messages.length > 0) {
      flatListRef.current.scrollToEnd({ animated: true });
    }
  }, [messages.length]);

  useEffect(() => {
    scrollToEnd();
  }, [messages.length, scrollToEnd]);

  const renderMessage = useCallback(({ item }: { item: ChatMessage }) => {
    const isUser = item.role === "user";

    return (
      <View
        className={`mb-3 max-w-[85%] ${isUser ? "self-end" : "self-start"}`}
      >
        <View
          className={`px-4 py-3 rounded-2xl ${
            isUser
              ? "bg-primary rounded-br-md"
              : "bg-surface border border-gray-200 rounded-bl-md"
          }`}
        >
          <Text
            className={`text-base leading-6 ${
              isUser ? "text-white" : "text-text"
            }`}
          >
            {item.content}
          </Text>
        </View>
        <Text
          className={`text-xs text-textSecondary mt-1 ${
            isUser ? "text-right" : "text-left"
          }`}
        >
          {new Date(item.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </Text>
      </View>
    );
  }, []);

  const renderEmptyState = () => (
    <View className="flex-1 justify-center items-center px-6">
      <View className="w-16 h-16 bg-primary/10 rounded-full items-center justify-center mb-4">
        <Text className="text-3xl">🏃</Text>
      </View>
      <Text className="text-xl font-bold text-text text-center mb-2">
        AI Training Assistant
      </Text>
      <Text className="text-textSecondary text-center mb-6">
        Ask me anything about your training plan, pace recommendations, or how
        to adjust for life's unexpected moments.
      </Text>

      {!profile?.geminiApiKey && (
        <View className="bg-warning/10 border border-warning/30 rounded-xl p-4 mb-6 w-full">
          <Text className="text-warning font-semibold mb-1">
            Limited Mode Active
          </Text>
          <Text className="text-textSecondary text-sm">
            Add your Gemini API key in Settings for personalized AI coaching
            based on your training data.
          </Text>
        </View>
      )}

      <Text className="text-textSecondary text-sm mb-3">Try asking:</Text>
      <View className="w-full">
        {SUGGESTED_PROMPTS.map((prompt, index) => (
          <TouchableOpacity
            key={index}
            onPress={() => handleSuggestedPrompt(prompt)}
            className="bg-surface border border-gray-200 rounded-xl px-4 py-3 mb-2"
            activeOpacity={0.7}
          >
            <Text className="text-text">{prompt}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderSuggestedPrompts = () => {
    if (messages.length > 0) return null;

    return (
      <View className="px-4 pb-2">
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={SUGGESTED_PROMPTS}
          keyExtractor={(item, index) => `prompt-${index}`}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => handleSuggestedPrompt(item)}
              className="bg-surface border border-gray-200 rounded-full px-4 py-2 mr-2"
              activeOpacity={0.7}
            >
              <Text className="text-text text-sm">{item}</Text>
            </TouchableOpacity>
          )}
        />
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        {/* Header */}
        <View className="px-4 py-3 border-b border-gray-200 bg-surface">
          <Text className="text-xl font-bold text-text">AI Assistant</Text>
          <Text className="text-sm text-textSecondary">
            Your personal running coach
          </Text>
        </View>

        {/* Messages */}
        {messages.length === 0 ? (
          renderEmptyState()
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingVertical: 16,
              flexGrow: 1,
            }}
            onContentSizeChange={scrollToEnd}
            showsVerticalScrollIndicator={false}
          />
        )}

        {/* Loading indicator */}
        {isLoading && (
          <View className="px-4 pb-2">
            <View className="flex-row items-center bg-surface border border-gray-200 rounded-2xl rounded-bl-md px-4 py-3 self-start max-w-[85%]">
              <ActivityIndicator size="small" color="#FF6B35" />
              <Text className="text-textSecondary ml-2">Thinking...</Text>
            </View>
          </View>
        )}

        {/* Suggested prompts (horizontal scroll when there are messages) */}
        {messages.length > 0 && !isLoading && (
          <View className="px-4 pb-2">
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={SUGGESTED_PROMPTS}
              keyExtractor={(item, index) => `prompt-inline-${index}`}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => handleSuggestedPrompt(item)}
                  className="bg-surface border border-gray-200 rounded-full px-3 py-1.5 mr-2"
                  activeOpacity={0.7}
                >
                  <Text className="text-textSecondary text-xs">{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        )}

        {/* Input area */}
        <View className="px-4 py-3 border-t border-gray-200 bg-surface">
          <View className="flex-row items-end">
            <View className="flex-1 bg-background rounded-2xl border border-gray-200 px-4 py-2 mr-2 max-h-32">
              <TextInput
                value={inputText}
                onChangeText={setInputText}
                placeholder="Ask about your training..."
                placeholderTextColor="#6B7280"
                multiline
                className="text-text text-base min-h-[24px] max-h-24"
                editable={!isLoading}
                onSubmitEditing={handleSend}
                blurOnSubmit={false}
              />
            </View>
            <TouchableOpacity
              onPress={handleSend}
              disabled={!inputText.trim() || isLoading}
              className={`w-11 h-11 rounded-full items-center justify-center ${
                inputText.trim() && !isLoading ? "bg-primary" : "bg-gray-300"
              }`}
              activeOpacity={0.7}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text className="text-white text-lg font-bold">
                  {"\u2191"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
