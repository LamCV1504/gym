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

export function dailyNutrition(date: string) {
  const macros = mealLogs
    .filter((meal) => meal.date === date)
    .reduce(
      (total, meal) => ({
        protein: total.protein + meal.protein,
        carbs: total.carbs + meal.carbs,
        fat: total.fat + meal.fat,
      }),
      { protein: 0, carbs: 0, fat: 0 },
    );
  return nutritionTotals(macros,dailyMacroTargets);
}

export function nutritionTotals(macros:Record<"protein"|"carbs"|"fat",number>,dailyMacroTargets:typeof macros){
  const calories = { protein: macros.protein * 4, carbs: macros.carbs * 4, fat: macros.fat * 9 };
  const caloriesIn = calories.protein + calories.carbs + calories.fat;
  const targets = { protein: dailyMacroTargets.protein * 4, carbs: dailyMacroTargets.carbs * 4, fat: dailyMacroTargets.fat * 9 };
  const calorieTarget = targets.protein + targets.carbs + targets.fat;
  return { macros, calories, targets, caloriesIn, calorieTarget };
}
