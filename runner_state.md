# Runner App - Development State

**Last Updated:** 2026-01-19
**Latest Session Changes:** Major bug fixes and feature additions

---

## Goal

Build a personalized marathon/running training app with React Native + Expo, featuring:
- Multi-distance support (5K, 10K, Half, Full Marathon)
- Training plan generation with phases (base/build/peak/taper)
- Configurable runs per week (3-6 days)
- Weekly calendar view with multiple workouts per day
- Proper workout variety (easy, tempo, interval, long runs)
- VDOT-based pace zones (Jack Daniels methodology)
- HealthKit sync for Apple Watch data
- AI assistant powered by Gemini
- Smart plan adjustments based on performance
- Skip to next phase feature for advanced users

---

## Tech Stack

- **Framework:** Expo SDK 54, React Native
- **Language:** TypeScript
- **Styling:** NativeWind (Tailwind CSS)
- **State:** Zustand
- **Database:** expo-sqlite (local)
- **Navigation:** React Navigation (stack + tabs)

---

## Current State

**Status:** All 18 phases implemented, app runs in iOS simulator.

### Session Bug Fixes & Features

1. **WorkoutDetailScreen Loading Fix**
   - Problem: Screen showed "Loading..." forever when clicking a day
   - Cause: Was searching `plan.weeks` which is always empty after load
   - Fix: Changed to use flat `workouts` array from planStore

2. **Multiple Workouts Per Day**
   - Problem: Only one workout shown per day (Map used single value)
   - Fix: Changed `Map<string, PlannedWorkout>` to `Map<string, PlannedWorkout[]>`
   - DayCard rewritten to render multiple WorkoutItem components

3. **Configurable Runs Per Week**
   - Added `runsPerWeek` field to UserProfile (3-6 days)
   - New onboarding step for selection
   - Database migration adds `runs_per_week` column
   - Plan generator uses this for workout distribution

4. **VDOT-Based Pace Calculation**
   - Complete rewrite of paceCalculator.ts
   - Uses Jack Daniels VDOT methodology (industry standard)
   - VDOT table from 30-80 with interpolation
   - Accurate pace zones: recovery, easy, marathon, tempo, interval

5. **Workout Variety by Phase**
   - Complete rewrite of planGenerator.ts
   - Phase-based workout distribution:
     - Base: long + easy (+ tempo if 4+ runs/week)
     - Build: long + tempo + interval
     - Peak: long + tempo + interval (highest intensity)
     - Taper: long + tempo (reduced volume)
   - Progressive distance increases within phases

6. **Skip to Next Phase Feature**
   - New "Skip to Next Phase" button on Dashboard
   - Calculates current phase from week number
   - Auto-regenerates plan with phase-appropriate workouts
   - Confirmation dialog before skipping

7. **ScrollView Fixes**
   - Fixed scrolling in Settings, Dashboard, WorkoutDetail screens
   - NativeWind `className="flex-1"` doesn't work for ScrollView
   - Solution: Use `style={{ flex: 1 }}` and `contentContainerStyle={{ paddingBottom: 100 }}`

---

## Key Architecture Decisions

1. **Local-first:** All data stored in SQLite on device
2. **Flat workouts array:** `planStore.workouts[]` is the source of truth for workout lookups
   - `plan.weeks` is empty after loading (only used during generation)
3. **VDOT methodology:** Industry-standard pace zones based on marathon target time
4. **Phase-based training:** Workout types vary by training phase
5. **Multiple workouts per day:** Strength training can coexist with easy runs

---

## Key Files

```
/Users/feifeimac/Vibe Coding/runner/
├── App.tsx                          # Loads profile, plan, workouts on init
├── src/
│   ├── screens/
│   │   ├── onboarding/OnboardingScreen.tsx  # Multi-step, distance + runsPerWeek
│   │   ├── home/HomeScreen.tsx              # Weekly calendar, multiple workouts/day
│   │   ├── dashboard/DashboardScreen.tsx    # Stats, skip phase button
│   │   ├── workout/WorkoutDetailScreen.tsx  # Uses workouts array
│   │   ├── assistant/AssistantScreen.tsx    # Gemini chat
│   │   └── settings/SettingsScreen.tsx      # Profile editing
│   ├── stores/
│   │   ├── planStore.ts      # workouts[], skipToNextPhase with regeneration
│   │   ├── userStore.ts      # profile with runsPerWeek
│   │   └── workoutStore.ts   # completedWorkouts, sync
│   ├── services/
│   │   ├── database.ts       # SQLite init, runs_per_week migration
│   │   ├── planGenerator.ts  # Phase-based workout variety
│   │   ├── planAdjuster.ts   # Smart adjustments
│   │   ├── healthKit.ts      # Mock HealthKit service
│   │   └── geminiService.ts  # AI chat with context
│   ├── components/
│   │   ├── calendar/         # WeekHeader, DayCard (multiple workouts)
│   │   ├── dashboard/        # StatCard, PhaseIndicator, ActivityList
│   │   └── workout/          # SegmentCard, WorkoutHeader, ExerciseCard
│   ├── navigation/           # types.ts, index.tsx, TabNavigator.tsx
│   ├── types/index.ts        # UserProfile with runsPerWeek
│   └── utils/
│       ├── paceCalculator.ts # VDOT-based pace zones
│       └── dateUtils.ts
```

---

## VDOT Pace Zones

The app uses Jack Daniels' VDOT methodology:

| Zone | Purpose | % of Max |
|------|---------|----------|
| Recovery | Active recovery | ~65% |
| Easy | Aerobic base | ~70% |
| Marathon | Race pace | ~80% |
| Tempo | Lactate threshold | ~88% |
| Interval | VO2max | ~95% |

Paces are calculated from marathon target time using VDOT lookup table with interpolation.

---

## Training Phases

| Phase | Weeks | Focus | Workout Types |
|-------|-------|-------|---------------|
| Base | ~35% | Aerobic foundation | Long + Easy + Tempo (optional) |
| Build | ~35% | Speed development | Long + Tempo + Interval |
| Peak | ~20% | Race preparation | Long + Tempo + Interval |
| Taper | 2 weeks | Recovery & freshness | Long + Tempo (reduced) |

---

## Open TODOs

- [ ] **Real HealthKit integration** - Currently mock, needs expo-health-kit setup
- [ ] **Date picker UI** - Currently text input (YYYY-MM-DD), should use native picker
- [ ] **SafeAreaView warning** - Migrate to react-native-safe-area-context
- [ ] **Test on physical device**
- [ ] **Drag & drop workouts** - Mentioned in plan but not implemented

---

## How to Run

```bash
cd "/Users/feifeimac/Vibe Coding/runner"
npx expo start --ios
```

Press `i` to open iOS simulator if not auto-launched.

---

## Files Modified This Session

| File | Changes |
|------|---------|
| `WorkoutDetailScreen.tsx` | Uses workouts array, scroll fix |
| `HomeScreen.tsx` | Map<string, PlannedWorkout[]> for multiple per day |
| `DayCard.tsx` | Rewritten to render multiple WorkoutItem components |
| `paceCalculator.ts` | Complete rewrite with VDOT methodology |
| `planGenerator.ts` | Complete rewrite with phase-based workout variety |
| `planStore.ts` | skipToNextPhase with plan auto-regeneration |
| `DashboardScreen.tsx` | Skip phase button, scroll fix |
| `SettingsScreen.tsx` | Scroll fix |
| `OnboardingScreen.tsx` | runsPerWeek selection step |
| `types/index.ts` | runsPerWeek added to UserProfile |
| `database.ts` | Migration for runs_per_week column |
| `userStore.ts` | runsPerWeek persistence |
