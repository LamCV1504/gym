"use client";

import { Dumbbell, Flame, HeartPulse, Utensils } from "lucide-react";
import { useTranslation } from "react-i18next";
import { allCheckIns, previewTodayKey } from "./StatsSection/streak-mock";
import { dailyMacroTargets, mealLogs } from "./nutrition-mock";

type DailySummaryProps = {
  completedSets: number;
  totalSets: number;
  cardioMinutes: number;
  onCardioMinutesChange: (minutes: number) => void;
};

export function DailySummary({ completedSets, totalSets, cardioMinutes, onCardioMinutesChange }: DailySummaryProps) {
  const { t, i18n } = useTranslation();
  const format = new Intl.NumberFormat(i18n.language);
  const macros = mealLogs
    .filter((meal) => meal.date === previewTodayKey)
    .reduce(
      (total, meal) => ({
        protein: total.protein + meal.protein,
        carbs: total.carbs + meal.carbs,
        fat: total.fat + meal.fat,
      }),
      { protein: 0, carbs: 0, fat: 0 },
    );
  const caloriesIn = macros.protein * 4 + macros.carbs * 4 + macros.fat * 9;
  const calorieTarget = dailyMacroTargets.protein * 4 + dailyMacroTargets.carbs * 4 + dailyMacroTargets.fat * 9;
  const todayActivities = allCheckIns.find((checkIn) => checkIn.date === previewTodayKey)?.activities ?? [];
  const strengthBudget = todayActivities
    .filter((activity) => activity.type === "strength")
    .reduce((total, activity) => total + activity.calories, 0);
  const cardioBudget = todayActivities
    .filter((activity) => activity.type === "cardio")
    .reduce((total, activity) => total + activity.calories, 0);
  const cardioCalories = Math.round((cardioBudget / 30) * cardioMinutes);
  const strengthCalories = Math.round(strengthBudget * (totalSets ? completedSets / totalSets : 0));

  return (
    <section aria-label={t("home.daily.title", "Today's overview")} className="shrink-0 border-b border-border/70 px-5 pb-5 pt-5 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary-text">
            <Flame size={15} aria-hidden="true" />{t("home.daily.burned", "Calories burned today")}
          </p>
          <p className="mt-1 text-4xl font-semibold tabular-nums text-foreground">
            {format.format(strengthCalories + cardioCalories)}<span className="ml-1 text-sm font-normal text-muted-foreground">kcal</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{t("home.daily.burnedEstimate", "Estimated from logged sets and cardio")}</p>
        </div>
        <div className="rounded-xl border border-border/70 bg-background/35 px-3 py-2 text-right">
          <p className="flex items-center justify-end gap-1 text-xs text-muted-foreground"><Utensils size={13} aria-hidden="true" />{t("home.daily.caloriesIn", "Calories in")}</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">{format.format(caloriesIn)}<span className="ml-1 text-xs font-normal text-muted-foreground">/ {format.format(calorieTarget)} kcal</span></p>
          <p className="text-xs text-muted-foreground">{format.format(Math.max(0, calorieTarget - caloriesIn))} {t("home.daily.remaining", "remaining")}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><Dumbbell size={13} aria-hidden="true" />{t("home.streak.strength", "Strength")} {format.format(strengthCalories)} kcal</span>
        <span className="flex items-center gap-1"><HeartPulse size={13} aria-hidden="true" />{t("home.streak.cardio", "Cardio")} {format.format(cardioCalories)} kcal</span>
        <div className="flex items-center gap-1 rounded-full border border-border/70 px-1 py-0.5">
          <button type="button" onClick={() => onCardioMinutesChange(Math.max(0, cardioMinutes - 5))} disabled={cardioMinutes === 0} aria-label={t("home.daily.lessCardio", "Subtract 5 cardio minutes")} className="flex size-5 items-center justify-center rounded-full text-sm hover:bg-muted disabled:opacity-40">−</button>
          <span className="min-w-12 text-center tabular-nums">{cardioMinutes} {t("home.daily.minutes", "min")}</span>
          <button type="button" onClick={() => onCardioMinutesChange(cardioMinutes + 5)} aria-label={t("home.daily.moreCardio", "Add 5 cardio minutes")} className="flex size-5 items-center justify-center rounded-full text-sm hover:bg-muted">+</button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2" aria-label={t("home.daily.macros", "Macros consumed today")}>
        {(["protein", "carbs", "fat"] as const).map((key) => {
          const amount = macros[key];
          const target = dailyMacroTargets[key];
          return (
            <div key={key} className="min-w-0 rounded-xl border border-border/60 bg-background/30 px-3 py-2.5">
              <p className="truncate text-xs text-muted-foreground">{t(`home.daily.${key}`, key)}</p>
              <p className="mt-1 whitespace-nowrap text-sm font-semibold tabular-nums sm:text-base">{amount}<span className="text-xs font-normal text-muted-foreground">/{target}g</span></p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={amount} aria-valuemin={0} aria-valuemax={target} aria-label={t(`home.daily.${key}`, key)}>
                <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (amount / target) * 100)}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
