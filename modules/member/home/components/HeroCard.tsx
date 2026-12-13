"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAppStore } from "@/stores/app-store";
import { useAuthStore } from "@/stores/auth-store";
import { useProfileStore } from "@/modules/member/profile/hooks/useProfile";
import { BodyStatsCard } from "./StatsSection/StatsOverview";

export default function Hero() {
  const { goal, currentProgress, message } = useAppStore();
  const accountGender = useAuthStore((state) => state.user?.gender);
  const profileGender = useProfileStore((state) => state.profile?.gender);
  const [displayPercent, setDisplayPercent] = useState(0);
  const { t } = useTranslation();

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
    ? "/member-hero-male.png"
    : gender === "female" || gender === "nữ" || gender === "nu"
      ? "/member-hero-female.png"
      : "/member-hero-reference.png";

  return (
    <section
      aria-label={t("home.hero.goalProgress.prefix", "Goal progress")}
      className="relative isolate flex h-full w-full min-w-0 overflow-hidden rounded-2xl border border-primary/4 bg-[#08090b]/65 text-white shadow-[0_20px_60px_rgba(0,0,0,0.1)] backdrop-blur-4xl"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-10 w-px bg-gradient-to-b from-primary via-primary/60 to-transparent opacity-80 blur-sm" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-10 top-0 h-full w-32 bg-[radial-gradient(circle_at_left,color-mix(in_oklab,var(--primary)_10%,transparent),transparent_70%)] blur-xl" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 -right-[10%] w-[110%] opacity-70 sm:-right-[6%] sm:w-[90%] sm:opacity-80">
        <Image
          src={heroImage}
          alt=""
          fill
          sizes="(max-width: 640px) 110vw, (max-width: 1280px) 90vw, 55vw"
          className="object-cover object-[75%_top] sm:object-right-top"
          priority
          unoptimized
        />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-[47%] bg-black/10 backdrop-blur-[6px] [mask-image:linear-gradient(to_right,black_0%,black_45%,transparent_100%)] sm:w-[59%]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/50 via-black/15 to-transparent" />

      <div className="relative z-10 flex w-full flex-col justify-between gap-3 p-5 sm:p-6">
        <div className="max-w-[85%] sm:max-w-[78%]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/65">Your fitness goal</p>
          <p className="mt-2 whitespace-nowrap text-[clamp(1.125rem,2.5vw,2rem)] font-semibold uppercase leading-tight text-white">{goal}</p>
          <p className="mt-1 text-6xl font-bold leading-none tracking-tight text-primary sm:text-7xl">{displayPercent}%</p>
          <p className="mt-2 max-w-sm text-xs leading-relaxed text-white/75 sm:text-sm">
            {t(`home.hero.motivations.${motivationKey}.0`, message)}
          </p>
        </div>

        <div className="w-full max-w-[375px] sm:max-w-[60%]">
          <BodyStatsCard />
        </div>
      </div>
    </section>
  );
}
