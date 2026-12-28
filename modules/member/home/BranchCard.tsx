"use client";

import { useId, type ReactNode } from "react";
import { Area, AreaChart, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";

import { useClasses } from "../classes/hooks/use-classes";
import { UsersRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAppStore } from "@/stores/app-store";
import TodayClassesCard from "./TodayClassCard";

const capacity = 140;
const occupancyByLevel = { Low: 46, Medium: 86, High: 124 } as const;
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

// Preview only: project the recent hourly change with diminishing weight.
function crowdSeries(now: number, occupancy: number) {
  const hour = 3_600_000;
  const history = [52, 61, 58, 72, occupancy];
  const trend = (occupancy - history[1]) / 3;
  return [
    ...history.map((count, i) => ({
      hour: clock.format(now - (4 - i) * hour), count,
      forecast: i === 4 ? count : null,
    })),
    ...[1, 2, 3].map(step => ({
      hour: clock.format(now + step * hour), count: null,
      forecast: Math.max(0, Math.min(capacity, Math.round(occupancy + trend * (1 - 0.7 ** step) / 0.3))),
    })),
  ];
}

export default function BranchCard({ branch, action }: { branch?: string; action?: ReactNode }) {
  const { t } = useTranslation();
  const registered = useAppStore(s => s.branchName);
  const level = useAppStore(s => s.crowdLevel);
  const branchName = branch ?? registered;
  const { now, tr } = useClasses();
  const crowdLevel = branchName === registered ? level : (["Low", "Medium", "High"] as const)[Math.floor(now / 60000) % 3];
  const occupancy = occupancyByLevel[crowdLevel];
  const percent = Math.round((occupancy / capacity) * 100);
  const crowdTone = crowdLevel === "Low" ? "text-success" : crowdLevel === "High" ? "text-destructive" : "text-warning";
  const gradientId = useId();

  const minute = Math.floor(now / 60_000) * 60_000;
  const crowdHistory = minute ? crowdSeries(minute, occupancy) : [];
  const forecastLabel = tr("Dự báo", "Forecast", "予測");

  return (
    <section aria-label={t("home.branch.title", "Current branch")} className="flex h-[410px] min-w-0 flex-col gap-2 overflow-hidden rounded-2xl px-3 py-3 text-card-foreground xl:h-full" data-surface="glass">
      <div className="shrink-0">
        <div className="flex items-center justify-between gap-2"><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {t("home.branch.title", "Current branch")} · {t("home.branch.preview", "Preview data")}
        </p>{action}</div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold">{branchName}</h2>
          <span className={`rounded-full bg-current/10 px-2 py-0.5 text-[10px] font-semibold ${crowdTone}`}>
            {t(`home.branch.level.${crowdLevel}`, crowdLevel)}
          </span>
          <span className="ml-auto flex items-center gap-1 text-xs tabular-nums text-muted-foreground" title={t("home.branch.crowd", "Crowd level")}>
            <UsersRound size={13} aria-hidden="true" />{occupancy}/{capacity}
            <strong className="ml-1 text-base text-foreground">{percent}%</strong>
          </span>
        </div>
        <div className="h-[72px] w-full text-[10px]" aria-label={t("home.branch.hourly", "Hourly crowd trend")}>
          <AreaChart responsive width="100%" height="100%" data={crowdHistory} margin={{ top: 5, right: 16, bottom: 0, left: 16 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.48} />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.03} />
              </linearGradient>
            </defs>
            <XAxis dataKey="hour" axisLine={false} tickLine={false} height={18} minTickGap={8} tick={{ fill: "var(--muted-foreground)" }} />
            <YAxis hide domain={[0, capacity]} />
            <Tooltip cursor={{ stroke: "var(--primary)", strokeDasharray: "3 3" }}
              contentStyle={{ background: "var(--card)", borderRadius: 8, border: "none", color: "var(--foreground)" }}
              formatter={(value, name, item) => item.dataKey === "forecast" && item.payload.count != null ? null : [`${value}/${capacity}`, name]} />
            <Area dataKey="count" name={t("home.branch.people", "people")} type="monotone" stroke="var(--primary)" strokeWidth={2}
              fill={`url(#${gradientId})`} fillOpacity={1} isAnimationActive={false} />
            <Area dataKey="forecast" name={forecastLabel} type="monotone" stroke="var(--primary)" strokeWidth={2}
              strokeDasharray="4 4" fill={`url(#${gradientId})`} fillOpacity={0.35} isAnimationActive={false} />
            {minute > 0 && <ReferenceLine x={clock.format(minute)} stroke="var(--foreground)" strokeOpacity={0.8} />}
          </AreaChart>
        </div>
        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
          <span>{tr("Hiện tại", "Now", "現在")} · {minute ? clock.format(minute) : "--:--"}</span>
          <span className="flex items-center gap-1"><span className="w-4 border-t border-dashed border-primary" />{forecastLabel} +3h</span>
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <TodayClassesCard selectedBranch={branchName} />
      </div>
    </section>
  );
}
