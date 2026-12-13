"use client";

import { useTranslation } from "react-i18next";
import { StreakCard } from "./StreakCard";

export function AnalysisSection() {
  const { t } = useTranslation();

  return (
    <section className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 sm:p-6" aria-label={t("home.streak.activityTitle", "Training activity")}>
      <h2 className="text-xl font-semibold text-foreground">{t("home.streak.activityTitle", "Training activity")}</h2>
      <StreakCard />
    </section>
  );
}
