"use client";

import { useTranslation } from "react-i18next";
import { StreakCard } from "./StreakCard";

export function AnalysisSection() {
  const { t } = useTranslation();

  return (
    <section data-surface="glass" className="flex min-w-0 flex-col gap-2 rounded-2xl px-4 py-3 sm:px-5" aria-label={t("home.streak.activityTitle", "Training activity")}>
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/75">{t("home.streak.activityTitle", "Training activity")}</h2>
      <StreakCard />
    </section>
  );
}
