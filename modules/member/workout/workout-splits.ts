import type { Phase, Targets } from "./model";

const push = [
  "Bench Press",
  "Push Up",
  "Incline Dumbbell Press",
  "Shoulder Press",
  "Lateral Raise",
  "Triceps Pushdown",
];
const pull = ["Pull Up", "Lat Pulldown", "Seated Cable Row", "Dumbbell Row", "Face Pull", "Biceps Curl"];
const legs = ["Squat", "Leg Press", "Lunges", "Leg Extension", "Leg Curl", "Calf Raise"];
export const suggestions = {
  auto: [],
  push,
  pull,
  legs,
  upper: [...push.slice(0, 3), ...pull.slice(0, 3), "Shoulder Press", "Biceps Curl", "Triceps Pushdown"],
  lower: ["Deadlift", "Romanian Deadlift", "Hip Thrust", ...legs],
  full: ["Squat", "Bench Press", "Pull Up", "Deadlift", "Push Up", "Lunges", "Dumbbell Row"],
  core: ["Dead Bug", "Bicycle Crunch", "Leg Raise", "Russian Twist", "Bird Dog"],
  cardio: ["Jumping Jacks", "Mountain Climbers", "Burpees", "High Knees", "Jump Rope"],
  rest: [],
};
export type Split = keyof typeof suggestions;
export const splitLabels: Record<Split, string> = {
  auto: "",
  push: "Push",
  pull: "Pull",
  legs: "Legs",
  upper: "Upper",
  lower: "Lower",
  full: "Full Body",
  core: "Core",
  cardio: "Cardio",
  rest: "Rest",
};
export const weeklySplits: { name: string; days: Split[] }[] = [
  { name: "PPL + Upper / Lower", days: ["push", "pull", "legs", "upper", "lower", "rest", "cardio"] },
  { name: "Push / Pull / Legs", days: ["push", "rest", "pull", "rest", "legs", "cardio", "rest"] },
  { name: "Upper / Lower", days: ["upper", "lower", "rest", "upper", "lower", "cardio", "rest"] },
  { name: "Full Body", days: ["full", "rest", "cardio", "full", "rest", "full", "rest"] },
];

export function applySplits(phase: Phase, targets: Targets, splits: Split[]): Phase {
  const clearRest = (values: number[]) => values.map((n, i) => (splits[i] === "rest" ? 0 : n));
  return {
    ...phase,
    splits,
    week: phase.week.map((rows, i) => (splits[i] === "rest" ? [] : rows)),
    targets: {
      ...targets,
      duration: clearRest(targets.duration),
      aerobic: clearRest(targets.aerobic),
      burn: clearRest(targets.burn),
    },
  };
}
