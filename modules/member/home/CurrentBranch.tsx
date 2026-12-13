"use client";

import { Clock3, MapPin, UsersRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAppStore } from "@/stores/app-store";
import TodayClassesCard from "./TodayClassCard";

const capacity = 140;
const occupancyByLevel = { Low: 46, Medium: 86, High: 124 } as const;
const hourlyCheckIns = [
  { hour: "12", count: 45 },
  { hour: "13", count: 52 },
  { hour: "14", count: 61 },
  { hour: "15", count: 58 },
  { hour: "16", count: 72 },
];

export default function CurrentBranch() {
  const { t } = useTranslation();
  const { branchName, crowdLevel } = useAppStore();
  const occupancy = occupancyByLevel[crowdLevel];
  const percent = Math.round((occupancy / capacity) * 100);
  const crowdTone = crowdLevel === "Low" ? "text-success" : crowdLevel === "High" ? "text-destructive" : "text-warning";
  const crowdBar = crowdLevel === "Low" ? "bg-success" : crowdLevel === "High" ? "bg-destructive" : "bg-primary";
  const crowdHistory = [...hourlyCheckIns, { hour: "17", count: occupancy }];

  return (
    <section aria-label={t("home.branch.title", "Current branch")} className="flex h-[650px] min-w-0 flex-col overflow-hidden rounded-2xl border border-primary/5 bg-card/75 text-card-foreground shadow-[0_20px_60px_rgba(0,0,0,0.1)] backdrop-blur-2xl">
      <div className="shrink-0 px-5 pb-4 pt-5 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{t("home.branch.title", "Current branch")} · {t("home.branch.preview", "Preview data")}</p>
            <h2 className="mt-1 text-xl font-semibold text-foreground">{branchName}</h2>
          </div>
          <MapPin size={18} className="text-primary-text" aria-hidden="true" />
        </div>

        <div className="mt-4 rounded-xl border border-border/60 bg-background/35 px-4 py-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><UsersRound size={14} aria-hidden="true" />{t("home.branch.crowd", "Crowd level")}</p>
              <p className={`mt-1 text-lg font-semibold ${crowdTone}`}>{t(`home.branch.level.${crowdLevel}`, crowdLevel)}</p>
            </div>
            <p className="text-right text-2xl font-semibold tabular-nums">{percent}%<span className="ml-1 block text-xs font-normal text-muted-foreground sm:inline">{t("home.branch.capacity", "capacity")}</span></p>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={occupancy} aria-valuemin={0} aria-valuemax={capacity} aria-label={t("home.branch.occupancy", "People at branch")}>
            <div className={`h-full rounded-full ${crowdBar}`} style={{ width: `${percent}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>{occupancy}/{capacity} {t("home.branch.people", "people")}</span>
            <span className="flex items-center gap-1"><Clock3 size={12} aria-hidden="true" />{t("home.branch.updated", "Updated")} 17:30 · {t("home.branch.lastCheckIn", "Last check-in")} 17:24</span>
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>{t("home.branch.hourly", "Hourly crowd trend")}</span>
            <span>12:00–17:30</span>
          </div>
          <div className="grid grid-cols-6 gap-2" aria-label={t("home.branch.hourly", "Hourly crowd trend")}>
            {crowdHistory.map(({ hour, count }) => (
              <div key={hour} className="text-center" title={`${hour}:00 · ${count}/${capacity}`}>
                <div className="flex h-9 items-end overflow-hidden rounded-sm bg-muted/70">
                  <div className={`w-full rounded-sm ${hour === "17" ? "bg-primary" : "bg-primary/35"}`} style={{ height: `${(count / capacity) * 100}%` }} />
                </div>
                <span className="mt-1 block text-[10px] tabular-nums text-muted-foreground">{hour}:00</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto border-t border-border/70 px-5 py-4 sm:px-6">
        <TodayClassesCard />
      </div>
    </section>
  );
}
