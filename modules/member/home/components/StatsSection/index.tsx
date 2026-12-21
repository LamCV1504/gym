"use client";

import { useTranslation } from "react-i18next";
import { StreakCard } from "./StreakCard";

export function AnalysisSection() {
  const { t } = useTranslation();

  return (
    <section className="home-activity-card flex min-w-0 flex-col gap-2 rounded-2xl bg-card px-4 py-3 ring-1 ring-inset ring-border sm:px-5 dark:bg-white/4 dark:backdrop-blur-md" aria-label={t("home.streak.activityTitle", "Training activity")}>
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/75">{t("home.streak.activityTitle", "Training activity")}</h2>
      <StreakCard />
    </section>
  );
}
