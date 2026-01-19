// src/services/geminiService.ts
import {
  TrainingPlan,
  CompletedWorkout,
  UserProfile,
  PlannedWorkout,
} from "../types";
import { formatPace, formatTime } from "../utils/paceCalculator";
import { format, parseISO, differenceInDays, addDays } from "date-fns";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

interface GeminiResponse {
  candidates?: Array<{
    content: {
      parts: Array<{
        text: string;
      }>;
    };
  }>;
  error?: {
    message: string;
  };
}

const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

/**
 * Build context string from training plan, workouts, and profile
 */
export function buildContext(
  plan: TrainingPlan | null,
  completedWorkouts: CompletedWorkout[],
  profile: UserProfile | null,
  plannedWorkouts: PlannedWorkout[]
): string {
  if (!profile || !plan) {
    return "No training data available yet. The user is still setting up their training plan.";
  }

  const today = new Date();
  const todayStr = format(today, "yyyy-MM-dd");
  const marathonDate = parseISO(profile.marathonDate);
  const daysUntilMarathon = differenceInDays(marathonDate, today);
  const targetTime = formatTime(profile.targetTimeSeconds);

  // Get recent completed workouts (last 7 days)
  const sevenDaysAgo = format(addDays(today, -7), "yyyy-MM-dd");
  const recentWorkouts = completedWorkouts.filter(
    (w) => w.date >= sevenDaysAgo && w.date <= todayStr
  );

  // Get upcoming planned workouts (next 7 days)
  const sevenDaysAhead = format(addDays(today, 7), "yyyy-MM-dd");
  const upcomingWorkouts = plannedWorkouts.filter(
    (w) => w.date >= todayStr && w.date <= sevenDaysAhead && w.status === "planned"
  );

  // Calculate recent performance stats
  const totalRecentDistance = recentWorkouts.reduce(
    (sum, w) => sum + w.distanceKm,
    0
  );
  const avgRecentPace =
    recentWorkouts.length > 0
      ? recentWorkouts.reduce((sum, w) => sum + w.averagePaceSecondsPerKm, 0) /
        recentWorkouts.length
      : 0;

  // Format pace zones
  const paceZonesStr = plan.paceZones
    ? `Recovery: ${formatPace(plan.paceZones.recovery)}/km, Easy: ${formatPace(
        plan.paceZones.easy
      )}/km, Marathon: ${formatPace(plan.paceZones.marathon)}/km, Tempo: ${formatPace(
        plan.paceZones.tempo
      )}/km, Interval: ${formatPace(plan.paceZones.interval)}/km`
    : "Not set";

  let context = `## Runner's Training Context

### Goal
- Marathon Date: ${format(marathonDate, "MMMM d, yyyy")}
- Days Until Marathon: ${daysUntilMarathon}
- Target Finish Time: ${targetTime}

### Pace Zones
${paceZonesStr}

### Recent Training (Last 7 Days)
- Workouts Completed: ${recentWorkouts.length}
- Total Distance: ${totalRecentDistance.toFixed(1)} km
${avgRecentPace > 0 ? `- Average Pace: ${formatPace(avgRecentPace)}/km` : ""}
`;

  if (recentWorkouts.length > 0) {
    context += "\nRecent Workout Details:\n";
    recentWorkouts.slice(0, 5).forEach((w) => {
      context += `- ${format(parseISO(w.date), "MMM d")}: ${w.distanceKm.toFixed(1)} km at ${formatPace(
        w.averagePaceSecondsPerKm
      )}/km\n`;
    });
  }

  if (upcomingWorkouts.length > 0) {
    context += "\n### Upcoming Workouts\n";
    upcomingWorkouts.slice(0, 5).forEach((w) => {
      context += `- ${format(parseISO(w.date), "MMM d")}: ${w.title} - ${w.totalDistanceKm.toFixed(1)} km (${w.type})\n`;
      if (w.description) {
        context += `  ${w.description}\n`;
      }
    });
  }

  // Check for missed workouts
  const missedWorkouts = plannedWorkouts.filter(
    (w) => w.date < todayStr && w.status === "skipped"
  );
  if (missedWorkouts.length > 0) {
    const recentMissed = missedWorkouts.slice(-3);
    context += "\n### Recently Missed Workouts\n";
    recentMissed.forEach((w) => {
      context += `- ${format(parseISO(w.date), "MMM d")}: ${w.title} (${w.type})\n`;
    });
  }

  return context;
}

/**
 * Generate mock response when no API key is available
 */
function generateMockResponse(message: string): string {
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes("missed") || lowerMessage.includes("skip")) {
    return `Great question about missed workouts! Here's my advice:

1. **Don't try to make it up immediately** - Adding extra volume after a missed workout can lead to injury.

2. **Look at your week as a whole** - If you missed an easy run, you can likely just continue with your plan. If you missed a key workout (tempo, long run, or intervals), consider these options:
   - Move it to your next rest day if within 2 days
   - Shorten it and add to another workout
   - Simply skip it and move on

3. **Prioritize quality over quantity** - It's better to be slightly undertrained than overtrained or injured.

To give you more specific advice, I'd need your Gemini API key set up in Settings. That way I can analyze your actual training data!`;
  }

  if (lowerMessage.includes("pace") || lowerMessage.includes("tomorrow")) {
    return `For pace recommendations, I'd suggest:

**Easy/Recovery Runs**: Run at a conversational pace where you could easily chat. This should feel comfortable and not strenuous.

**Long Runs**: Start 10-15 seconds slower than your easy pace and let your body find its rhythm. Don't push the pace unless you're doing a progression run.

**Tempo Runs**: This should feel "comfortably hard" - you can speak in short phrases but not hold a conversation.

For personalized pace recommendations based on your actual training data and goals, please add your Gemini API key in Settings!`;
  }

  if (lowerMessage.includes("track") || lowerMessage.includes("goal") || lowerMessage.includes("on track")) {
    return `To evaluate if you're on track for your goal, consider these key indicators:

1. **Consistency** - Are you completing 80%+ of your planned workouts?

2. **Long Run Progression** - Is your long run distance building appropriately?

3. **Workout Quality** - Are you hitting your target paces in tempo and interval sessions?

4. **Recovery** - Are you bouncing back well between hard efforts?

5. **No Injury Concerns** - Persistent aches or pains are warning signs.

For a detailed analysis of your actual progress toward your marathon goal, add your Gemini API key in Settings. I'll be able to analyze your training history and give you personalized feedback!`;
  }

  return `I'm your AI training assistant! I can help with:

- **Adjusting for missed workouts** - Life happens, I'll help you adapt
- **Pace recommendations** - Based on your fitness and goals
- **Training progress** - Understanding if you're on track
- **Recovery advice** - When to push and when to rest

To unlock personalized advice based on your actual training data, please add your Gemini API key in Settings. Without it, I can only provide general guidance.

What would you like to know about your training?`;
}

/**
 * Send message to Gemini API
 */
export async function sendMessage(
  message: string,
  context: string,
  conversationHistory: ChatMessage[],
  apiKey?: string
): Promise<string> {
  // Return mock response if no API key
  if (!apiKey) {
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 500));
    return generateMockResponse(message);
  }

  // Build conversation history for context
  const historyText = conversationHistory
    .slice(-6) // Keep last 6 messages for context
    .map((msg) => `${msg.role === "user" ? "User" : "Assistant"}: ${msg.content}`)
    .join("\n\n");

  const systemPrompt = `You are an expert running coach and AI assistant for a marathon training app. You have access to the runner's training data and should provide personalized, actionable advice.

${context}

Guidelines:
- Be encouraging but honest about training status
- Give specific, actionable recommendations
- Consider the runner's goal marathon and time remaining
- Reference their actual pace zones and recent workouts when relevant
- Keep responses concise but helpful (2-3 paragraphs max)
- If asked about paces, reference their specific pace zones
- Warn about potential overtraining or injury risks if you notice concerning patterns

Previous conversation:
${historyText}`;

  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `${systemPrompt}\n\nUser: ${message}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1024,
          topP: 0.8,
          topK: 40,
        },
        safetySettings: [
          {
            category: "HARM_CATEGORY_HARASSMENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
          {
            category: "HARM_CATEGORY_HATE_SPEECH",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
          {
            category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
          {
            category: "HARM_CATEGORY_DANGEROUS_CONTENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
        ],
      }),
    });

    const data: GeminiResponse = await response.json();

    if (data.error) {
      throw new Error(data.error.message);
    }

    if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
      return data.candidates[0].content.parts[0].text;
    }

    throw new Error("Unexpected response format from Gemini API");
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes("API key")) {
        return "There seems to be an issue with your API key. Please check that it's valid in Settings.";
      }
      return `I encountered an error: ${error.message}. Please try again.`;
    }
    return "Something went wrong. Please try again later.";
  }
}

/**
 * Suggested prompts for the assistant
 */
export const SUGGESTED_PROMPTS = [
  "How should I adjust for a missed workout?",
  "What pace should I run tomorrow?",
  "Am I on track for my goal?",
  "How should I prepare for my long run?",
];
