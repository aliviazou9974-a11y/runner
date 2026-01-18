// src/utils/paceCalculator.ts
import { PaceZones } from "../types";

/**
 * Calculate pace zones based on target marathon time
 * @param targetTimeSeconds - Target marathon finish time in seconds
 * @returns PaceZones object with seconds per km for each zone
 */
export function calculatePaceZones(targetTimeSeconds: number): PaceZones {
  const marathonDistanceKm = 42.195;
  const marathonPace = targetTimeSeconds / marathonDistanceKm;

  return {
    recovery: Math.round(marathonPace + 90), // +90s per km
    easy: Math.round(marathonPace + 60),     // +60s per km
    marathon: Math.round(marathonPace),       // target pace
    tempo: Math.round(marathonPace - 20),     // -20s per km
    interval: Math.round(marathonPace - 50),  // -50s per km
  };
}

/**
 * Format pace from seconds per km to "M:SS" string
 */
export function formatPace(secondsPerKm: number): string {
  const minutes = Math.floor(secondsPerKm / 60);
  const seconds = Math.round(secondsPerKm % 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/**
 * Parse pace string "M:SS" to seconds per km
 */
export function parsePace(paceString: string): number {
  const [minutes, seconds] = paceString.split(":").map(Number);
  return minutes * 60 + seconds;
}

/**
 * Format time from seconds to "H:MM:SS" or "M:SS"
 */
export function formatTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.round(totalSeconds % 60);

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/**
 * Parse time string to seconds
 */
export function parseTime(timeString: string): number {
  const parts = timeString.split(":").map(Number);
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return parts[0] * 60 + parts[1];
}

/**
 * Get pace description for workout type
 */
export function getPaceDescription(
  type: "easy" | "long" | "tempo" | "interval" | "recovery",
  paceZones: PaceZones
): string {
  const paceMap = {
    easy: paceZones.easy,
    long: paceZones.easy + 15, // slightly slower than easy
    tempo: paceZones.tempo,
    interval: paceZones.interval,
    recovery: paceZones.recovery,
  };
  return `${formatPace(paceMap[type])}/km`;
}
