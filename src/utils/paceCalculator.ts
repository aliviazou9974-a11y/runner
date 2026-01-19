// src/utils/paceCalculator.ts
import { PaceZones } from "../types";

/**
 * VDOT (Jack Daniels) based pace calculations
 * This is the industry standard for marathon training pace zones.
 *
 * Reference: "Daniels' Running Formula" by Jack Daniels
 *
 * The VDOT system calculates training paces based on race performance.
 * Each VDOT value corresponds to specific training paces for different zones.
 */

// VDOT lookup table - maps VDOT value to marathon time in seconds
// and corresponding training paces (seconds per km)
const VDOT_TABLE: { vdot: number; marathonSeconds: number; paces: PaceZones }[] = [
  { vdot: 30, marathonSeconds: 20520, paces: { recovery: 468, easy: 438, marathon: 486, tempo: 420, interval: 378 } }, // 5:42:00
  { vdot: 32, marathonSeconds: 19080, paces: { recovery: 450, easy: 420, marathon: 452, tempo: 402, interval: 360 } }, // 5:18:00
  { vdot: 34, marathonSeconds: 17820, paces: { recovery: 432, easy: 402, marathon: 423, tempo: 384, interval: 342 } }, // 4:57:00
  { vdot: 36, marathonSeconds: 16680, paces: { recovery: 414, easy: 384, marathon: 396, tempo: 366, interval: 330 } }, // 4:38:00
  { vdot: 38, marathonSeconds: 15660, paces: { recovery: 396, easy: 366, marathon: 372, tempo: 348, interval: 318 } }, // 4:21:00
  { vdot: 40, marathonSeconds: 14760, paces: { recovery: 378, easy: 354, marathon: 350, tempo: 330, interval: 306 } }, // 4:06:00
  { vdot: 42, marathonSeconds: 13920, paces: { recovery: 366, easy: 342, marathon: 330, tempo: 318, interval: 294 } }, // 3:52:00
  { vdot: 44, marathonSeconds: 13200, paces: { recovery: 354, easy: 330, marathon: 313, tempo: 306, interval: 282 } }, // 3:40:00
  { vdot: 46, marathonSeconds: 12540, paces: { recovery: 342, easy: 318, marathon: 298, tempo: 294, interval: 270 } }, // 3:29:00
  { vdot: 48, marathonSeconds: 11940, paces: { recovery: 330, easy: 306, marathon: 283, tempo: 282, interval: 264 } }, // 3:19:00
  { vdot: 50, marathonSeconds: 11400, paces: { recovery: 318, easy: 300, marathon: 270, tempo: 270, interval: 252 } }, // 3:10:00
  { vdot: 52, marathonSeconds: 10920, paces: { recovery: 312, easy: 288, marathon: 259, tempo: 264, interval: 246 } }, // 3:02:00
  { vdot: 54, marathonSeconds: 10440, paces: { recovery: 300, easy: 282, marathon: 248, tempo: 252, interval: 234 } }, // 2:54:00
  { vdot: 56, marathonSeconds: 10020, paces: { recovery: 294, easy: 270, marathon: 238, tempo: 246, interval: 228 } }, // 2:47:00
  { vdot: 58, marathonSeconds: 9660, paces: { recovery: 282, easy: 264, marathon: 229, tempo: 240, interval: 222 } }, // 2:41:00
  { vdot: 60, marathonSeconds: 9300, paces: { recovery: 276, easy: 258, marathon: 221, tempo: 234, interval: 216 } }, // 2:35:00
  { vdot: 62, marathonSeconds: 8940, paces: { recovery: 270, easy: 252, marathon: 212, tempo: 228, interval: 210 } }, // 2:29:00
  { vdot: 64, marathonSeconds: 8640, paces: { recovery: 264, easy: 246, marathon: 205, tempo: 222, interval: 204 } }, // 2:24:00
  { vdot: 66, marathonSeconds: 8340, paces: { recovery: 258, easy: 240, marathon: 198, tempo: 216, interval: 198 } }, // 2:19:00
  { vdot: 68, marathonSeconds: 8100, paces: { recovery: 252, easy: 234, marathon: 192, tempo: 210, interval: 192 } }, // 2:15:00
  { vdot: 70, marathonSeconds: 7860, paces: { recovery: 246, easy: 228, marathon: 186, tempo: 204, interval: 186 } }, // 2:11:00
  { vdot: 72, marathonSeconds: 7620, paces: { recovery: 240, easy: 222, marathon: 181, tempo: 198, interval: 180 } }, // 2:07:00
  { vdot: 74, marathonSeconds: 7440, paces: { recovery: 234, easy: 216, marathon: 176, tempo: 192, interval: 174 } }, // 2:04:00
  { vdot: 76, marathonSeconds: 7260, paces: { recovery: 228, easy: 210, marathon: 172, tempo: 186, interval: 168 } }, // 2:01:00
  { vdot: 78, marathonSeconds: 7080, paces: { recovery: 222, easy: 204, marathon: 168, tempo: 180, interval: 162 } }, // 1:58:00
  { vdot: 80, marathonSeconds: 6900, paces: { recovery: 216, easy: 198, marathon: 164, tempo: 174, interval: 156 } }, // 1:55:00
];

/**
 * Find VDOT value from target marathon time
 */
function findVDOTFromMarathonTime(targetTimeSeconds: number): number {
  // Find the two closest VDOT entries
  for (let i = 0; i < VDOT_TABLE.length - 1; i++) {
    const current = VDOT_TABLE[i];
    const next = VDOT_TABLE[i + 1];

    if (targetTimeSeconds <= current.marathonSeconds && targetTimeSeconds >= next.marathonSeconds) {
      // Linear interpolation between the two VDOT values
      const ratio = (current.marathonSeconds - targetTimeSeconds) / (current.marathonSeconds - next.marathonSeconds);
      return current.vdot + (next.vdot - current.vdot) * ratio;
    }
  }

  // Outside table bounds - extrapolate
  if (targetTimeSeconds > VDOT_TABLE[0].marathonSeconds) {
    return VDOT_TABLE[0].vdot; // Slower than table minimum
  }
  return VDOT_TABLE[VDOT_TABLE.length - 1].vdot; // Faster than table maximum
}

/**
 * Interpolate pace zones from VDOT value
 */
function interpolatePaceZones(vdot: number): PaceZones {
  // Find the two closest VDOT entries
  for (let i = 0; i < VDOT_TABLE.length - 1; i++) {
    const current = VDOT_TABLE[i];
    const next = VDOT_TABLE[i + 1];

    if (vdot >= current.vdot && vdot <= next.vdot) {
      const ratio = (vdot - current.vdot) / (next.vdot - current.vdot);
      return {
        recovery: Math.round(current.paces.recovery + (next.paces.recovery - current.paces.recovery) * ratio),
        easy: Math.round(current.paces.easy + (next.paces.easy - current.paces.easy) * ratio),
        marathon: Math.round(current.paces.marathon + (next.paces.marathon - current.paces.marathon) * ratio),
        tempo: Math.round(current.paces.tempo + (next.paces.tempo - current.paces.tempo) * ratio),
        interval: Math.round(current.paces.interval + (next.paces.interval - current.paces.interval) * ratio),
      };
    }
  }

  // Outside bounds
  if (vdot < VDOT_TABLE[0].vdot) {
    return VDOT_TABLE[0].paces;
  }
  return VDOT_TABLE[VDOT_TABLE.length - 1].paces;
}

/**
 * Calculate pace zones based on target marathon time using VDOT methodology
 * @param targetTimeSeconds - Target marathon finish time in seconds
 * @returns PaceZones object with seconds per km for each zone
 *
 * Zone descriptions:
 * - Recovery: Very easy, conversation pace, for recovery days (65-70% max HR)
 * - Easy: Comfortable aerobic pace, most training volume (70-75% max HR)
 * - Marathon: Goal race pace
 * - Tempo (Threshold): Comfortably hard, lactate threshold pace (85-90% max HR)
 * - Interval: Hard effort, VO2max development (95-100% max HR)
 */
export function calculatePaceZones(targetTimeSeconds: number): PaceZones {
  const vdot = findVDOTFromMarathonTime(targetTimeSeconds);
  return interpolatePaceZones(vdot);
}

/**
 * Calculate pace zones for different race distances
 * Adjusts the VDOT lookup based on race distance
 */
export function calculatePaceZonesForDistance(
  targetTimeSeconds: number,
  distanceKm: number
): PaceZones {
  // Convert non-marathon times to equivalent marathon time for VDOT lookup
  // Using standard VDOT conversion factors
  const marathonEquivalent = convertToMarathonTime(targetTimeSeconds, distanceKm);
  return calculatePaceZones(marathonEquivalent);
}

/**
 * Convert a race time at any distance to equivalent marathon time
 * Based on Riegel's formula with adjustments for VDOT correlation
 */
function convertToMarathonTime(timeSeconds: number, distanceKm: number): number {
  const marathonKm = 42.195;
  // Riegel exponent (typical value is 1.06, adjusted for longer distances)
  const exponent = 1.06;
  return timeSeconds * Math.pow(marathonKm / distanceKm, exponent);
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
    long: paceZones.easy + 10, // slightly slower than easy for long runs
    tempo: paceZones.tempo,
    interval: paceZones.interval,
    recovery: paceZones.recovery,
  };
  return `${formatPace(paceMap[type])}/km`;
}

/**
 * Get a human-readable description of the pace zone
 */
export function getPaceZoneDescription(zone: keyof PaceZones): string {
  const descriptions: Record<keyof PaceZones, string> = {
    recovery: "Very easy, conversation pace for recovery",
    easy: "Comfortable aerobic pace, should be able to hold conversation",
    marathon: "Your goal race pace",
    tempo: "Comfortably hard, can speak in short sentences",
    interval: "Hard effort, limited speaking ability",
  };
  return descriptions[zone];
}
