// src/stores/userStore.ts
import { create } from "zustand";
import { UserProfile } from "../types";
import { getDatabase } from "../services/database";

interface UserState {
  profile: UserProfile | null;
  isLoading: boolean;
  loadProfile: () => Promise<void>;
  saveProfile: (profile: Partial<UserProfile>) => Promise<void>;
  setGeminiApiKey: (key: string) => Promise<void>;
}

export const useUserStore = create<UserState>((set, get) => ({
  profile: null,
  isLoading: true,

  loadProfile: async () => {
    const db = getDatabase();
    const result = await db.getFirstAsync<any>(
      "SELECT * FROM user_profile LIMIT 1"
    );

    if (result) {
      set({
        profile: {
          id: result.id,
          marathonDate: result.marathon_date,
          targetTimeSeconds: result.target_time_seconds,
          preferredTrainingDays: JSON.parse(result.preferred_training_days),
          runsPerWeek: result.runs_per_week ?? 4,
          accentColor: result.accent_color,
          geminiApiKey: result.gemini_api_key,
          onboardingCompleted: result.onboarding_completed === 1,
        },
        isLoading: false,
      });
    } else {
      set({ profile: null, isLoading: false });
    }
  },

  saveProfile: async (profileData) => {
    const db = getDatabase();
    const existing = get().profile;

    if (existing) {
      await db.runAsync(
        `UPDATE user_profile SET
          marathon_date = ?,
          target_time_seconds = ?,
          preferred_training_days = ?,
          runs_per_week = ?,
          accent_color = ?,
          gemini_api_key = ?,
          onboarding_completed = ?
        WHERE id = ?`,
        [
          profileData.marathonDate ?? existing.marathonDate,
          profileData.targetTimeSeconds ?? existing.targetTimeSeconds,
          JSON.stringify(profileData.preferredTrainingDays ?? existing.preferredTrainingDays),
          profileData.runsPerWeek ?? existing.runsPerWeek,
          profileData.accentColor ?? existing.accentColor,
          profileData.geminiApiKey ?? existing.geminiApiKey ?? null,
          profileData.onboardingCompleted ?? existing.onboardingCompleted ? 1 : 0,
          existing.id,
        ]
      );
    } else {
      const id = `user_${Date.now()}`;
      await db.runAsync(
        `INSERT INTO user_profile (id, marathon_date, target_time_seconds, preferred_training_days, runs_per_week, accent_color, gemini_api_key, onboarding_completed)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          profileData.marathonDate!,
          profileData.targetTimeSeconds!,
          JSON.stringify(profileData.preferredTrainingDays ?? [1, 2, 3, 4, 5, 6]),
          profileData.runsPerWeek ?? 4,
          profileData.accentColor ?? "#FF6B35",
          profileData.geminiApiKey ?? null,
          profileData.onboardingCompleted ? 1 : 0,
        ]
      );
    }

    await get().loadProfile();
  },

  setGeminiApiKey: async (key: string) => {
    await get().saveProfile({ geminiApiKey: key });
  },
}));
