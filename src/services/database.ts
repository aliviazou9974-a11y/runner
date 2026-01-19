// src/services/database.ts
import * as SQLite from "expo-sqlite";

let db: SQLite.SQLiteDatabase;

export async function initDatabase(): Promise<void> {
  db = await SQLite.openDatabaseAsync("runner.db");

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS user_profile (
      id TEXT PRIMARY KEY,
      marathon_date TEXT NOT NULL,
      target_time_seconds INTEGER NOT NULL,
      preferred_training_days TEXT NOT NULL,
      accent_color TEXT NOT NULL DEFAULT '#FF6B35',
      gemini_api_key TEXT,
      onboarding_completed INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS training_plan (
      id TEXT PRIMARY KEY,
      marathon_date TEXT NOT NULL,
      target_time_seconds INTEGER NOT NULL,
      pace_zones TEXT NOT NULL,
      current_week INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      last_adjusted_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS planned_workout (
      id TEXT PRIMARY KEY,
      plan_id TEXT NOT NULL,
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      segments TEXT NOT NULL,
      total_distance_km REAL NOT NULL,
      total_duration_minutes INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'planned',
      ai_generated INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (plan_id) REFERENCES training_plan(id)
    );

    CREATE TABLE IF NOT EXISTS completed_workout (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      distance_km REAL NOT NULL,
      duration_minutes REAL NOT NULL,
      average_pace_seconds_per_km REAL NOT NULL,
      heart_rate_avg INTEGER,
      heart_rate_max INTEGER,
      source TEXT NOT NULL,
      linked_planned_workout_id TEXT,
      FOREIGN KEY (linked_planned_workout_id) REFERENCES planned_workout(id)
    );

    CREATE INDEX IF NOT EXISTS idx_planned_workout_date ON planned_workout(date);
    CREATE INDEX IF NOT EXISTS idx_completed_workout_date ON completed_workout(date);
  `);

  // Migration: Add runs_per_week column if it doesn't exist
  try {
    await db.runAsync(
      `ALTER TABLE user_profile ADD COLUMN runs_per_week INTEGER NOT NULL DEFAULT 4`
    );
  } catch {
    // Column already exists, ignore error
  }
}

export function getDatabase(): SQLite.SQLiteDatabase {
  if (!db) {
    throw new Error("Database not initialized. Call initDatabase() first.");
  }
  return db;
}
