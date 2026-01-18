# Runner Training App - Design Document

## Overview

A personalized marathon training app that generates weekly plans based on your goal and automatically adjusts based on Apple Watch data.

**Target User:** Beginner marathon runner who wants access to advanced training features.

## Platform & Distribution

- **Framework:** React Native + Expo
- **Distribution:** Free Apple Developer account (personal use, rebuild every 7 days)
- **Data sync:** Apple HealthKit (Apple Watch auto-sync)
- **Storage:** Local (SQLite/Realm) — all data stays on device
- **Future option:** Upgrade to $99/year + TestFlight/App Store

## Core Features

### 1. Training Plan Generation

**Inputs:**
- Marathon date
- Target finish time
- HealthKit data (last 4-6 weeks of running history)

**Plan Structure:**
- Base phase — Build aerobic foundation, gradual mileage increase
- Build phase — Introduce tempo runs, longer intervals
- Peak phase — Race-specific workouts, highest intensity
- Taper phase — Reduce volume, maintain sharpness

### 2. Workout Types

| Type | Purpose | Example |
|------|---------|---------|
| Easy run | Recovery, aerobic base | 5km @ conversational pace |
| Long run | Endurance | 18km @ easy pace |
| Tempo | Lactate threshold | 8km @ marathon pace +10s |
| Intervals | VO2max, speed | 6x800m @ 5K pace |
| Strength | Injury prevention | 30min bodyweight routine |
| Cross-train | Active recovery | Cycling, swimming |
| Rest | Recovery | Full rest day |

### 3. Specific Pace Targets

All paces calculated from target finish time. Example for 4-hour marathon:

| Workout Type | Pace Formula | Example |
|--------------|--------------|---------|
| Easy run | Marathon pace + 60-90s | 6:40-7:10/km |
| Long run | Marathon pace + 45-75s | 6:25-6:55/km |
| Marathon pace | Target race pace | 5:41/km |
| Tempo | Marathon pace - 15-20s | 5:20-5:25/km |
| Interval | Marathon pace - 45-60s | 4:40-5:00/km |
| Recovery | Whatever feels easy | 7:00+/km |

Paces adjust automatically based on actual performance data.

### 4. Smart Adjustment Algorithm

**After every synced workout:**

1. Completion check — Did you do the planned workout?
2. Performance analysis — Compare actual vs target pace, distance, heart rate
3. Pattern detection — Weekly assessment of trends

**Adjustment triggers:**

| Pattern Detected | Adjustment |
|------------------|------------|
| Missed 2+ runs this week | Reduce next week's volume 10-15% |
| Consistently faster than targets | Upgrade paces, improve predicted finish time |
| Consistently slower | Back off intensity, reassess goal |
| Skipping long runs | Reschedule to better day, flag importance |
| Strong on intervals, weak on tempo | Shift focus to threshold work |

**User control:**
- See "Plan adjusted" notification with reason
- Can undo/reject any automatic change
- Manual edits respected, not overwritten

### 5. Plan Flexibility

Users can manually:
- Drag & drop workouts to different days
- Swap two workouts
- Edit a workout (distance, pace, type)
- Skip a workout
- Add extra workouts

### 6. Strength Training

**2x per week, three focus areas:**

| Focus | Exercises | Duration |
|-------|-----------|----------|
| Lower body | Squats, lunges, calf raises, glute bridges | 25-30 min |
| Core | Planks, dead bugs, bird dogs, Russian twists | 20-25 min |
| Full body | Combination + push-ups, rows | 30-35 min |

**Each exercise includes:**
- Reps/sets or duration
- Animation/video demo
- Complete/skip option

### 7. Cross-Training & Recovery

- Cycling, swimming, elliptical options
- Scheduled on recovery days
- Warm-up routines before runs
- Cool-down stretches after
- Mobility work on rest days

### 8. AI Workout Assistant

**Powered by:** Google Gemini API (user provides own API key, stored locally)

**Capabilities:**

| User Says | AI Does |
|-----------|---------|
| "Design a 30min upper body workout" | Generates custom strength session, swaps with scheduled workout |
| "I'm feeling tired, make today easier" | Adjusts today's workout (shorter distance, slower pace) |
| "Swap my long run to Sunday" | Moves the workout, adjusts the week |
| "Add a 5K easy run tomorrow" | Inserts new workout into plan |
| "What should my pace be for tempo runs?" | Explains with user's specific calculated paces |
| "Why was my plan adjusted?" | Explains recent automatic changes |
| "Create a recovery week" | Generates lighter week respecting plan structure |

**How it works:**
1. User types or speaks request (device speech-to-text)
2. Request sent to Gemini with context (current plan, fitness data, paces)
3. AI generates structured response (new workout, plan modification, explanation)
4. App parses response and applies changes
5. User sees updated plan with "AI suggested" badge
6. User can accept, modify, or reject the change

**Context provided to AI:**
- Current training plan and phase
- User's pace zones and fitness level
- Recent workout history
- Scheduled workouts for the week
- User's preferences (training days, etc.)

**Cost:** Free tier covers ~60 requests/minute (plenty for personal use)

## UI Design

### Visual Style

- Light mode default (Runna-inspired)
- Bold typography, clear hierarchy
- User-selectable accent color
- Cards with subtle shadows, rounded corners
- Progress rings and animated charts

### Screen Structure

**1. Weekly Calendar (Home)**
- Week number and weeks until race
- 7-day grid with workout cards
- Each card shows: workout type, distance, pace zone
- Tap to expand workout details
- Today's workout highlighted

**2. Workout Detail**
- Workout type + total distance/time
- Segment breakdown with exact paces
- "Start Workout" button
- Post-workout: actual vs planned comparison

**3. Progress Dashboard**
- Predicted finish time (prominent)
- Weekly mileage chart (last 8 weeks)
- Fitness trend line
- Training load gauge (low/optimal/high)
- Pace improvement graphs

**4. Onboarding**
- Set marathon date
- Set target finish time
- Connect HealthKit
- Pick accent color
- Select preferred training days

**5. Settings**
- Edit goal (date, target time)
- Resync HealthKit
- Export data
- Gemini API key setup
- Preferences

**6. AI Assistant (floating button or tab)**
- Chat-style interface
- Text input + microphone button
- Shows AI suggestions with accept/reject buttons
- History of recent AI interactions

## Data Model

### User Profile
- marathonDate: Date
- targetTime: Duration (seconds)
- preferredTrainingDays: [weekdays]
- accentColor: string
- currentWeek: number

### Workout (planned)
- id: string
- date: Date
- type: easy | long | tempo | interval | strength | cross | rest
- segments: [{ distance, targetPace, description }]
- totalDistance: number
- totalDuration: number
- status: planned | completed | skipped | modified

### Workout (completed, from HealthKit)
- id: string
- date: Date
- distance: number
- duration: number
- averagePace: number
- heartRate: { avg, max }
- route: [coordinates] (optional)

### Training Plan
- id: string
- weeks: [Week]
- currentPhase: base | build | peak | taper
- generatedAt: Date
- lastAdjusted: Date

### Analytics
- predictedFinishTime: Duration
- weeklyMileage: [{ week, distance }]
- fitnessScore: number
- fatigueScore: number
- paceZones: { easy, marathon, tempo, interval }

## Technical Architecture

```
┌─────────────────────────────────────────────┐
│                   App                        │
├─────────────────────────────────────────────┤
│  UI Layer (React Native + Expo)             │
│  - Screens (Calendar, Workout, Dashboard)   │
│  - Components (WorkoutCard, Chart, etc.)    │
├─────────────────────────────────────────────┤
│  State Management (Context or Zustand)      │
│  - User state                               │
│  - Training plan state                      │
│  - Synced workouts state                    │
├─────────────────────────────────────────────┤
│  Services Layer                             │
│  - HealthKit sync service                   │
│  - Plan generation algorithm                │
│  - Smart adjustment algorithm               │
│  - Pace calculator                          │
│  - AI assistant service (Gemini API)        │
├─────────────────────────────────────────────┤
│  Data Layer (SQLite/Realm)                  │
│  - Local persistence                        │
│  - Query interface                          │
└─────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────┐
│          Apple HealthKit                     │
│  - Workout data                             │
│  - Heart rate                               │
│  - Distance/pace                            │
└─────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────┐
│          Google Gemini API                   │
│  - Natural language processing              │
│  - Workout generation                       │
│  - Plan modifications                       │
└─────────────────────────────────────────────┘
```

## Not Included (YAGNI)

- Social features / sharing
- Backend / cloud sync (local only for now)
- Android support (iOS only for v1)
- Push notifications
- GPS tracking (use Apple Watch for this)
- Payment / subscription

## Success Criteria

1. App generates a valid training plan based on inputs
2. HealthKit syncs completed workouts automatically
3. Plan adjusts intelligently based on actual performance
4. User can view, edit, and rearrange workouts
5. Dashboard shows progress and predicted finish time
6. Strength workouts display with exercise demos
7. AI assistant can generate/modify workouts via natural language
8. UI feels modern and responsive like Runna
