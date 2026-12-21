"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { useAuthStore } from "@/stores/auth-store";
import { useProfileStore } from "@/modules/member/profile/hooks/useProfile";
import { GoalMetrics } from "./StatsSection/StatsOverview";
import { GymCheckIn } from "../../classes/components/check-in";

import Link from "next/link";
import {useJournal} from "../../workout/use-journal";
import {goalStats} from "../../workout/tracking";
export default function Hero() {

  const {data,today,locale,tr}=useJournal(true);
  const stats=data&&goalStats(data,today);
  const goal=data?.goal?.name??tr("Thiết lập mục tiêu","Set your goal","目標を設定");
  const currentProgress=stats?.progress??0;
  const accountGender = useAuthStore((state) => state.user?.gender);
  const profileGender = useProfileStore((state) => state.profile?.gender);
  const [displayPercent, setDisplayPercent] = useState(0);
  const { t, i18n } = useTranslation();

  useEffect(() => {
    let frame: number;
    let value = 0;

    const step = () => {
      value += (currentProgress - value) * 0.1;
      if (Math.abs(currentProgress - value) < 0.5) {
        setDisplayPercent(currentProgress);
        return;
      }
      setDisplayPercent(Math.round(value));
      frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [currentProgress]);

  const motivationKey = currentProgress >= 80 ? "highProgress" : currentProgress >= 40 ? "onTrack" : "needsAttention";
  const gender = (accountGender ?? profileGender)?.trim().toLowerCase();
  const heroImage = gender === "male" || gender === "nam"
    ? "/hero-obsidian-male.png"
    : gender === "female" || gender === "nữ" || gender === "nu"
      ? "/hero-obsidian-female.png"
      : "/member-hero-reference.png";

  return (
    <section
      data-home-highlight
      aria-label={t("home.hero.title")}
      className="@container relative isolate flex w-full min-w-0 rounded-2xl bg-[#08090b]/45 text-white backdrop-blur-xl backdrop-saturate-150 dark:bg-white/4 shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_16px_40px_rgb(0_0_0/0.14)]"
    >
      <div aria-hidden="true" className="home-goal-glow pointer-events-none absolute inset-0 rounded-[inherit] [mask-image:linear-gradient(to_right,black_20%,transparent_80%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-[4.75rem] bottom-0 overflow-hidden rounded-b-[inherit]">
        <Image
          src={heroImage}
          alt=""
          fill
          sizes="(max-width: 1280px) 100vw, 55vw"
          className={heroImage === "/member-hero-reference.png"
            ? "origin-top-right scale-110 object-contain object-right-top mix-blend-screen [mask-image:linear-gradient(to_bottom,transparent,black_12%)]"
            : "origin-top-right scale-[1.24] object-contain object-right-top"}
          preload
          unoptimized
        />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] bg-black/20 backdrop-blur-md [mask-image:linear-gradient(to_right,black_25%,transparent_60%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] bg-linear-to-t from-black/25 to-transparent to-28%" />

      <div className="relative z-10 flex w-full flex-col justify-between gap-2 px-4 py-3 sm:px-5">
        <div className="space-y-1">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/75"><Link href={"/"+locale+"/workout?tab=overview"}>{t("home.hero.title")}</Link></h2>
          <div className="flex w-full items-center gap-[2cqw] whitespace-nowrap">
            <span className="shrink-0 text-[clamp(1.5rem,8cqw,2.5rem)] leading-none font-bold tracking-tight text-primary tabular-nums">
              {stats?new Intl.NumberFormat(i18n.language, { style: "percent" }).format(displayPercent / 100):"—"}
            </span>
            <p title={goal} className="min-w-0 flex-1 truncate text-[clamp(0.75rem,4.6cqw,1.375rem)] font-semibold tracking-tight drop-shadow-md">{goal}</p>
          </div>
        </div>
        {stats?<GoalMetrics stats={stats}/>:<Link href={"/"+locale+"/workout?tab=overview"}>Goals &amp; Phases →</Link>}
        <div className="flex items-center gap-2 whitespace-nowrap @min-[30rem]:gap-3">
          <p className="min-w-0 truncate text-sm font-normal text-white/70">
            {stats&&t(`home.hero.motivations.${motivationKey}.0`)}
            {stats?<span className="ml-1 hidden @min-[36rem]:inline">{t("home.hero.checkInHook")}</span>:t("home.hero.checkInHook")}
          </p>
          <GymCheckIn />
        </div>
      </div>
    </section>
  );
}
