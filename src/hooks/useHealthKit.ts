// src/hooks/useHealthKit.ts
import { useState, useEffect, useCallback, useRef } from "react";
import {
  requestPermissions,
  checkPermissions,
  syncWorkouts,
  isHealthKitAvailable,
  PermissionResult,
} from "../services/healthKit";
import { CompletedWorkout } from "../types";

/**
 * State for the HealthKit hook
 */
export interface HealthKitState {
  /** Whether HealthKit is available on this device */
  isAvailable: boolean;
  /** Current permission status */
  permissionStatus: PermissionResult | null;
  /** Whether permissions have been granted */
  isAuthorized: boolean;
  /** Whether a sync is currently in progress */
  isSyncing: boolean;
  /** Last sync timestamp */
  lastSyncAt: Date | null;
  /** Error from last operation */
  error: string | null;
  /** Workouts from last sync (before being added to store) */
  syncedWorkouts: CompletedWorkout[];
}

/**
 * Actions returned by the hook
 */
export interface HealthKitActions {
  /** Request HealthKit permissions */
  requestAccess: () => Promise<boolean>;
  /** Sync workouts from HealthKit */
  sync: (startDate?: string, endDate?: string) => Promise<CompletedWorkout[]>;
  /** Clear any errors */
  clearError: () => void;
}

/**
 * Return type for useHealthKit hook
 */
export type UseHealthKitReturn = HealthKitState & HealthKitActions;

/**
 * Default date range for sync: last 30 days
 */
function getDefaultDateRange(): { startDate: string; endDate: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 30);

  return {
    startDate: start.toISOString().split("T")[0],
    endDate: end.toISOString().split("T")[0],
  };
}

/**
 * Hook for managing HealthKit integration
 *
 * Provides:
 * - Permission management (request and check)
 * - Workout sync functionality
 * - Auto-sync on launch if permitted
 * - Loading and error states
 *
 * @param options - Configuration options
 * @param options.autoSync - Whether to auto-sync on mount if authorized (default: true)
 * @param options.onWorkoutsSynced - Callback when workouts are synced
 *
 * @example
 * ```tsx
 * const { isAuthorized, isSyncing, requestAccess, sync } = useHealthKit({
 *   onWorkoutsSynced: (workouts) => {
 *     workouts.forEach(w => workoutStore.addCompletedWorkout(w));
 *   }
 * });
 * ```
 */
export function useHealthKit(options?: {
  autoSync?: boolean;
  onWorkoutsSynced?: (workouts: CompletedWorkout[]) => void;
}): UseHealthKitReturn {
  const { autoSync = true, onWorkoutsSynced } = options ?? {};

  // State
  const [isAvailable] = useState(() => isHealthKitAvailable());
  const [permissionStatus, setPermissionStatus] = useState<PermissionResult | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncedWorkouts, setSyncedWorkouts] = useState<CompletedWorkout[]>([]);

  // Track if we've done initial auto-sync
  const hasAutoSynced = useRef(false);

  // Derived state
  const isAuthorized = permissionStatus?.allGranted ?? false;

  /**
   * Request HealthKit permissions
   */
  const requestAccess = useCallback(async (): Promise<boolean> => {
    if (!isAvailable) {
      setError("HealthKit is not available on this device");
      return false;
    }

    try {
      setError(null);
      const result = await requestPermissions();
      setPermissionStatus(result);
      return result.allGranted;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to request permissions";
      setError(message);
      console.error("[useHealthKit] Permission request failed:", err);
      return false;
    }
  }, [isAvailable]);

  /**
   * Sync workouts from HealthKit
   */
  const sync = useCallback(async (
    startDate?: string,
    endDate?: string
  ): Promise<CompletedWorkout[]> => {
    if (!isAvailable) {
      setError("HealthKit is not available on this device");
      return [];
    }

    if (!isAuthorized) {
      setError("HealthKit permissions not granted");
      return [];
    }

    if (isSyncing) {
      console.log("[useHealthKit] Sync already in progress, skipping");
      return syncedWorkouts;
    }

    try {
      setError(null);
      setIsSyncing(true);

      const { startDate: defaultStart, endDate: defaultEnd } = getDefaultDateRange();
      const workouts = await syncWorkouts(
        startDate ?? defaultStart,
        endDate ?? defaultEnd
      );

      setSyncedWorkouts(workouts);
      setLastSyncAt(new Date());

      // Call callback if provided
      if (onWorkoutsSynced) {
        onWorkoutsSynced(workouts);
      }

      return workouts;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to sync workouts";
      setError(message);
      console.error("[useHealthKit] Sync failed:", err);
      return [];
    } finally {
      setIsSyncing(false);
    }
  }, [isAvailable, isAuthorized, isSyncing, syncedWorkouts, onWorkoutsSynced]);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Check permissions on mount
   */
  useEffect(() => {
    if (!isAvailable) return;

    checkPermissions()
      .then(setPermissionStatus)
      .catch((err) => {
        console.error("[useHealthKit] Failed to check permissions:", err);
      });
  }, [isAvailable]);

  /**
   * Auto-sync on launch if authorized
   */
  useEffect(() => {
    if (!autoSync) return;
    if (!isAuthorized) return;
    if (hasAutoSynced.current) return;
    if (isSyncing) return;

    hasAutoSynced.current = true;
    console.log("[useHealthKit] Auto-syncing on launch...");
    sync();
  }, [autoSync, isAuthorized, isSyncing, sync]);

  return {
    // State
    isAvailable,
    permissionStatus,
    isAuthorized,
    isSyncing,
    lastSyncAt,
    error,
    syncedWorkouts,
    // Actions
    requestAccess,
    sync,
    clearError,
  };
}

export default useHealthKit;
