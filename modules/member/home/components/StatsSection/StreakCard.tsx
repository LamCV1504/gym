"use client";

import { Hint } from "@/components/ui/tooltip";

import { Fragment } from "react";
import { CalendarCheck2, Trophy, Flame } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/auth-store";
import Link from "next/link";
import type {CheckIn,HeatmapDay} from "./streak-mock";
import {useJournal} from "../../../workout/use-journal";
import {useMembership} from "../../../membership/use-membership";
import {day as dayMs,monday} from "../../../classes/schedule";
import {iso,sets} from "../../../workout/model";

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
  const registeredAt = useAuthStore((state) => state.user?.registeredAt) ?? "";
  const {data,today,locale:language}=useJournal(true);
  const {query}=useMembership();
  const byDay=new Map<string,CheckIn>();
  for(const visit of query.data?.visits??[]){
    const date=iso(visit.date);
    byDay.set(date,{date,activities:[]});
  }
  for(const [timestamp,log] of Object.entries(data?.logs??{})){
    if(!log.finished)continue;
    const date=iso(Number(timestamp));
    const activities:CheckIn["activities"]=[];
    if(sets(log).length)activities.push({type:"strength",calories:log.burned??0});
    if(log.cardio)activities.push({type:"cardio",calories:activities.length?0:log.burned??0});
    byDay.set(date,{date,activities});
  }
  const allCheckIns=[...byDay.values()].sort((a,b)=>a.date.localeCompare(b.date));
  const heatmapWeeks=Array.from({length:12},(_,i)=>Array.from({length:7},(_,k)=>{
    const key=iso(monday(today)+((i-11)*7+k)*dayMs);
    return {key,date:new Date(key+"T12:00:00"),checkIn:byDay.get(key)};
  }));
  const locale = i18n.language === "vi" ? "vi-VN" : i18n.language === "ja" ? "ja-JP" : "en-US";
  const dateFormatter = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" });
  const monthFormatter = new Intl.DateTimeFormat(locale, { month: "short" });
  const currentWeek = heatmapWeeks[heatmapWeeks.length - 1];
  const completedDays = currentWeek.filter((day) => day.checkIn).length;
  const attendanceDays = allCheckIns.filter((checkIn) => checkIn.date >= registeredAt).length;
  let currentStreak = 0;
  let bestStreak = 0;
  let previousDay = 0;
  for (const { date } of allCheckIns) {
    if (date < registeredAt) continue;
    // ISO date keys are UTC midnights, independent of local daylight saving.
    const day = Date.parse(date) / 86_400_000;
    currentStreak = day === previousDay + 1 ? currentStreak + 1 : 1;
    bestStreak = Math.max(bestStreak, currentStreak);
    previousDay = day;
  }
  if (allCheckIns.at(-1)?.date !== iso(today)) currentStreak = 0;
  const summary = [
    { icon: CalendarCheck2, label: t("home.streak.daysShort", "Days"), value: String(attendanceDays), detail: t("home.streak.totalDetail", "Check-in days since registration") },
    { icon: Flame, label: t("home.streak.current"), value: currentStreak, detail: t("home.streak.currentDetail") },
    { icon: Trophy, label: t("home.streak.best"), value: bestStreak, detail: t("home.streak.bestDetail") },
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

    return `${date} · ${type}`+(calories?` · ${calories} kcal`:"");
  }

  return (
    <div className="@container flex min-w-0 flex-1 flex-col justify-between gap-1">
      <div className="grid grid-cols-3 gap-2">
        {summary.map(({ icon: Icon, label, value, detail }) => (
          <Hint key={label} text={detail}>
          <div role="group" tabIndex={0} aria-label={`${label}: ${value}. ${detail}`} className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl bg-linear-to-br from-white/70 to-primary/10 px-1 py-1.5 text-center shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_4px_12px_rgb(0_0_0/0.06)] backdrop-blur-xl outline-none focus-visible:ring-2 focus-visible:ring-primary dark:from-white/12 dark:to-white/3">
            <p className="flex max-w-full items-center justify-center gap-1 text-[10px] font-medium text-foreground/75">
              <Icon size={13} className="hidden shrink-0 text-primary-text @min-[19rem]:block" aria-hidden="true" />
              <span className="text-balance">{label}</span>
            </p>
            <p className="text-2xl leading-none font-bold tracking-tight text-foreground tabular-nums">{value}</p>
          </div>
          </Hint>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-[1rem_repeat(12,minmax(0,1fr))] gap-x-[3px] gap-y-0.5">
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
            <span className="flex items-center text-[9px] leading-none text-muted-foreground" aria-hidden="true">{weekday}</span>
            {heatmapWeeks.map((week) => {
              const day = week[dayIndex];
              const activities = day.checkIn?.activities ?? [];
              const calories = activities.reduce((total, activity) => total + activity.calories, 0);
              const details = dayDetails(day);
              const intensity = calorieIntensity(calories);

              return (
                <Hint key={day.key} text={details}>
                  <Link href={"/"+language+"/workout?tab=history&date="+day.key}
                    prefetch={false} aria-disabled={day.key>iso(today)} tabIndex={day.key>iso(today)?-1:0}
                    onClick={event=>{if(day.key>iso(today))event.preventDefault()}}
                    aria-label={details}
                    className="h-[clamp(0.5rem,1.3dvh,1rem)] w-full rounded-[3px] outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    style={{ backgroundColor: primaryShade(day.checkIn ? intensity : 6) }}
                  />
                </Hint>
              );
            })}
          </Fragment>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 text-[9px] text-muted-foreground">
        <p className="text-[11px]" title={t("home.streak.weekDetail")}>
          {t("home.streak.weekShort")} <strong className="ml-1 text-foreground tabular-nums">{completedDays}/7</strong>
        </p>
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
