"use client";

import { Fragment } from "react";
import { CalendarCheck2, Dumbbell, Flame, HeartPulse } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/auth-store";
import { allCheckIns, heatmapWeeks, mockRegistrationDate, type HeatmapDay } from "./streak-mock";

const weekdays = ["M", "T", "W", "T", "F", "S", "S"];
const intensitySteps = [18, 38, 60, 85];

function calorieIntensity(calories: number) {
  if (calories >= 450) return intensitySteps[3];
  if (calories >= 300) return intensitySteps[2];
  if (calories >= 150) return intensitySteps[1];
  return intensitySteps[0];
}

function primaryShade(intensity: number) {
  return `color-mix(in oklab, var(--primary) ${intensity}%, var(--card))`;
}

export function StreakCard() {
  const { t, i18n } = useTranslation();
  const registeredAt = useAuthStore((state) => state.user?.registeredAt) ?? mockRegistrationDate;
  const locale = i18n.language === "vi" ? "vi-VN" : i18n.language === "ja" ? "ja-JP" : "en-US";
  const dateFormatter = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" });
  const monthFormatter = new Intl.DateTimeFormat(locale, { month: "short" });
  const currentWeek = heatmapWeeks[heatmapWeeks.length - 1];
  const completedDays = currentWeek.filter((day) => day.checkIn).length;
  const attendanceDays = allCheckIns.filter((checkIn) => checkIn.date >= registeredAt).length;
  const averageDaysPerWeek = heatmapWeeks.reduce((total, week) => total + week.filter((day) => day.checkIn).length, 0) / heatmapWeeks.length;
  const summary = [
    { icon: CalendarCheck2, label: t("home.streak.daysShort", "Days"), value: String(attendanceDays), detail: t("home.streak.totalDetail", "Check-in days since registration") },
    { icon: Flame, label: t("home.streak.weekShort", "This week"), value: `${completedDays}/7`, detail: t("home.streak.weekDetail", "Check-ins this week") },
    { icon: Dumbbell, label: t("home.streak.averageShort", "Avg/week"), value: new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(averageDaysPerWeek), detail: t("home.streak.averageDetail", "Average training days per week over 12 weeks") },
  ];

  function dayDetails(day: HeatmapDay) {
    const date = dateFormatter.format(day.date);
    if (!day.checkIn) return `${date} · ${t("home.streak.noCheckIn", "No check-in")}`;

    const activities = day.checkIn.activities;
    const calories = activities.reduce((total, activity) => total + activity.calories, 0);
    const hasStrength = activities.some((activity) => activity.type === "strength");
    const hasCardio = activities.some((activity) => activity.type === "cardio");
    const type = hasStrength && hasCardio
      ? t("home.streak.mixed", "Strength + cardio")
      : hasStrength
        ? t("home.streak.strength", "Strength")
        : hasCardio
          ? t("home.streak.cardio", "Cardio")
          : t("home.streak.checkedIn", "Checked in");

    return `${date} · ${type} · ${calories} kcal`;
  }

  return (
    <div className="mt-4 min-w-0">
      <div className="grid grid-cols-3 divide-x divide-border">
        {summary.map(({ icon: Icon, label, value, detail }, index) => (
          <div key={label} role="group" tabIndex={0} aria-label={`${label}: ${value}. ${detail}`} className="group relative min-w-0 rounded-sm px-2 outline-none first:pl-0 last:pr-0 focus-visible:ring-2 focus-visible:ring-primary" title={detail}>
            <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Icon size={13} className="shrink-0 text-primary-text" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </p>
            <p className="mt-2 text-2xl font-semibold leading-none text-foreground">{value}</p>
            <span className={`pointer-events-none absolute bottom-full z-30 mb-1 hidden w-max max-w-44 rounded-lg border border-border bg-popover px-2 py-1 text-[10px] text-popover-foreground shadow-lg group-hover:block group-focus:block ${index === 2 ? "right-0" : "left-0"}`}>
              {detail}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-[1rem_repeat(12,minmax(0,1fr))] gap-[3px]">
        <span aria-hidden="true" />
        {heatmapWeeks.map((week, index) => {
          const monthStart = week.find((day) => day.date.getDate() === 1);
          return (
            <span key={week[0].key} className="relative z-10 overflow-visible whitespace-nowrap text-[9px] leading-4 text-muted-foreground">
              {index === 0 || monthStart ? monthFormatter.format((monthStart ?? week[0]).date) : ""}
            </span>
          );
        })}

        {weekdays.map((weekday, dayIndex) => (
          <Fragment key={dayIndex}>
            <span className="flex items-center text-[9px] text-muted-foreground" aria-hidden="true">{weekday}</span>
            {heatmapWeeks.map((week, weekIndex) => {
              const day = week[dayIndex];
              const activities = day.checkIn?.activities ?? [];
              const calories = activities.reduce((total, activity) => total + activity.calories, 0);
              const hasStrength = activities.some((activity) => activity.type === "strength");
              const hasCardio = activities.some((activity) => activity.type === "cardio");
              const details = dayDetails(day);
              const intensity = calorieIntensity(calories);

              return (
                <div key={day.key} className="group relative min-w-0">
                  <div
                    role="img"
                    tabIndex={0}
                    aria-label={details}
                    title={details}
                    className={`flex h-[14px] w-full items-center justify-center rounded-[3px] outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-4 ${day.checkIn ? (calories >= 300 ? "text-primary-foreground" : "text-foreground") : "text-muted-foreground"}`}
                    style={{ backgroundColor: primaryShade(day.checkIn ? intensity : 6) }}
                  >
                    {hasStrength && <Dumbbell size={hasCardio ? 7 : 11} strokeWidth={2.5} aria-hidden="true" />}
                    {hasCardio && <HeartPulse size={hasStrength ? 7 : 11} strokeWidth={2.5} aria-hidden="true" />}
                  </div>
                  <span className={`pointer-events-none absolute bottom-full z-30 mb-1.5 w-max max-w-44 rounded-lg border border-border bg-popover px-2 py-1 text-[10px] text-popover-foreground opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 ${weekIndex >= 8 ? "right-0" : "left-0"}`}>
                    {details}
                  </span>
                </div>
              );
            })}
          </Fragment>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-[9px] text-muted-foreground">
        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1"><Dumbbell size={11} aria-hidden="true" />{t("home.streak.strength", "Strength")}</span>
          <span className="flex items-center gap-1"><HeartPulse size={11} aria-hidden="true" />{t("home.streak.cardio", "Cardio")}</span>
        </div>
        <div className="flex items-center gap-1" aria-label={t("home.streak.calories", "Calories")}>
          <span>{t("home.streak.less", "Less")}</span>
          {[6, ...intensitySteps].map((intensity) => (
            <span key={intensity} className="h-2 w-3 rounded-[2px]" style={{ backgroundColor: primaryShade(intensity) }} aria-hidden="true" />
          ))}
          <span>{t("home.streak.more", "More")}</span>
        </div>
      </div>
    </div>
  );
}
