// src/constants/exercises.ts

export interface ExerciseDefinition {
  id: string;
  name: string;
  description: string;
  muscleGroups: string[];
  recommendedReps: number;
  recommendedSets: number;
  durationSeconds?: number;
  isTimeBased?: boolean;
}

export const RUNNER_EXERCISES: ExerciseDefinition[] = [
  {
    id: "squats",
    name: "Bodyweight Squats",
    description:
      "Stand with feet shoulder-width apart. Lower your body by bending your knees and pushing your hips back, keeping your chest up. Return to standing position.",
    muscleGroups: ["Quadriceps", "Glutes", "Hamstrings"],
    recommendedReps: 15,
    recommendedSets: 3,
  },
  {
    id: "lunges",
    name: "Walking Lunges",
    description:
      "Step forward with one leg, lowering your hips until both knees are bent at 90 degrees. Push off with your back foot and step through to the next lunge.",
    muscleGroups: ["Quadriceps", "Glutes", "Hamstrings", "Calves"],
    recommendedReps: 12,
    recommendedSets: 3,
  },
  {
    id: "plank",
    name: "Plank Hold",
    description:
      "Support your body on your forearms and toes, keeping your body in a straight line from head to heels. Engage your core and hold the position.",
    muscleGroups: ["Core", "Shoulders", "Lower Back"],
    recommendedReps: 1,
    recommendedSets: 3,
    durationSeconds: 45,
    isTimeBased: true,
  },
  {
    id: "calf-raises",
    name: "Calf Raises",
    description:
      "Stand on the edge of a step or flat ground. Rise up onto your toes, hold briefly, then lower your heels below the starting position for a full stretch.",
    muscleGroups: ["Calves", "Ankles"],
    recommendedReps: 20,
    recommendedSets: 3,
  },
  {
    id: "glute-bridges",
    name: "Glute Bridges",
    description:
      "Lie on your back with knees bent and feet flat on the floor. Lift your hips toward the ceiling by squeezing your glutes. Lower back down with control.",
    muscleGroups: ["Glutes", "Hamstrings", "Core"],
    recommendedReps: 15,
    recommendedSets: 3,
  },
  {
    id: "single-leg-deadlift",
    name: "Single-Leg Deadlift",
    description:
      "Stand on one leg, hinge at the hip while extending the other leg behind you. Keep your back flat and reach toward the ground. Return to standing.",
    muscleGroups: ["Hamstrings", "Glutes", "Core", "Balance"],
    recommendedReps: 10,
    recommendedSets: 3,
  },
  {
    id: "side-plank",
    name: "Side Plank",
    description:
      "Lie on your side and prop yourself up on your forearm. Lift your hips to create a straight line from head to feet. Hold and switch sides.",
    muscleGroups: ["Obliques", "Core", "Shoulders"],
    recommendedReps: 1,
    recommendedSets: 3,
    durationSeconds: 30,
    isTimeBased: true,
  },
  {
    id: "step-ups",
    name: "Step-Ups",
    description:
      "Step onto a bench or sturdy platform with one foot, driving through your heel to stand tall. Step back down and alternate legs.",
    muscleGroups: ["Quadriceps", "Glutes", "Calves"],
    recommendedReps: 12,
    recommendedSets: 3,
  },
  {
    id: "mountain-climbers",
    name: "Mountain Climbers",
    description:
      "Start in a high plank position. Rapidly alternate bringing each knee toward your chest while maintaining a strong core and flat back.",
    muscleGroups: ["Core", "Hip Flexors", "Shoulders", "Cardiovascular"],
    recommendedReps: 20,
    recommendedSets: 3,
  },
  {
    id: "bird-dog",
    name: "Bird Dog",
    description:
      "Start on hands and knees. Extend your right arm and left leg simultaneously, keeping your back flat. Return and switch sides.",
    muscleGroups: ["Core", "Lower Back", "Glutes", "Balance"],
    recommendedReps: 10,
    recommendedSets: 3,
  },
  {
    id: "hip-flexor-stretch",
    name: "Hip Flexor Lunge Stretch",
    description:
      "Kneel on one knee with the other foot forward. Push your hips forward gently while keeping your torso upright. Hold and switch sides.",
    muscleGroups: ["Hip Flexors", "Quadriceps"],
    recommendedReps: 1,
    recommendedSets: 2,
    durationSeconds: 30,
    isTimeBased: true,
  },
  {
    id: "wall-sit",
    name: "Wall Sit",
    description:
      "Lean against a wall and slide down until your thighs are parallel to the ground. Keep your back flat against the wall and hold.",
    muscleGroups: ["Quadriceps", "Glutes", "Core"],
    recommendedReps: 1,
    recommendedSets: 3,
    durationSeconds: 45,
    isTimeBased: true,
  },
  {
    id: "donkey-kicks",
    name: "Donkey Kicks",
    description:
      "Start on hands and knees. Keeping your knee bent, lift one leg up toward the ceiling, squeezing your glute at the top. Lower and repeat.",
    muscleGroups: ["Glutes", "Hamstrings", "Core"],
    recommendedReps: 15,
    recommendedSets: 3,
  },
  {
    id: "dead-bug",
    name: "Dead Bug",
    description:
      "Lie on your back with arms extended toward the ceiling and knees bent at 90 degrees. Lower opposite arm and leg toward the floor, then return.",
    muscleGroups: ["Core", "Hip Flexors", "Coordination"],
    recommendedReps: 10,
    recommendedSets: 3,
  },
  {
    id: "ankle-circles",
    name: "Ankle Circles",
    description:
      "Sit or stand and lift one foot off the ground. Rotate your ankle in circles, first clockwise then counterclockwise. Switch feet.",
    muscleGroups: ["Ankles", "Calves"],
    recommendedReps: 15,
    recommendedSets: 2,
  },
];

// Pre-defined workout templates for runners
export const STRENGTH_WORKOUT_TEMPLATES = {
  lower: {
    title: "Lower Body Strength",
    focus: "lower" as const,
    exerciseIds: [
      "squats",
      "lunges",
      "calf-raises",
      "glute-bridges",
      "step-ups",
      "single-leg-deadlift",
    ],
  },
  core: {
    title: "Core Stability",
    focus: "core" as const,
    exerciseIds: [
      "plank",
      "side-plank",
      "bird-dog",
      "dead-bug",
      "mountain-climbers",
      "glute-bridges",
    ],
  },
  full: {
    title: "Full Body Runner",
    focus: "full" as const,
    exerciseIds: [
      "squats",
      "lunges",
      "plank",
      "calf-raises",
      "glute-bridges",
      "bird-dog",
      "mountain-climbers",
      "wall-sit",
    ],
  },
};

// Helper function to get exercise by ID
export function getExerciseById(id: string): ExerciseDefinition | undefined {
  return RUNNER_EXERCISES.find((exercise) => exercise.id === id);
}

// Helper function to get exercises for a workout template
export function getExercisesForTemplate(
  templateKey: keyof typeof STRENGTH_WORKOUT_TEMPLATES
): ExerciseDefinition[] {
  const template = STRENGTH_WORKOUT_TEMPLATES[templateKey];
  return template.exerciseIds
    .map((id) => getExerciseById(id))
    .filter((exercise): exercise is ExerciseDefinition => exercise !== undefined);
}
