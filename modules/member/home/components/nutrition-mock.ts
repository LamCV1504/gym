import { previewTodayKey } from "./StatsSection/streak-mock";

export type MealLog = {
  date: string;
  protein: number;
  carbs: number;
  fat: number;
};

// Preview targets only; replace with the member's nutrition plan when available.
export const dailyMacroTargets = { protein: 160, carbs: 230, fat: 70 };

// Grams of each macro logged in the preview day.
export const mealLogs: MealLog[] = [
  { date: previewTodayKey, protein: 32, carbs: 48, fat: 14 },
  { date: previewTodayKey, protein: 45, carbs: 70, fat: 18 },
  { date: previewTodayKey, protein: 25, carbs: 35, fat: 9 },
  { date: previewTodayKey, protein: 39, carbs: 62, fat: 21 },
];
