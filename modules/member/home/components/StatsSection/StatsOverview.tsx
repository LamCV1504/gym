"use client";

import { Activity, Droplet, Scale } from "lucide-react";
import { useTranslation } from "react-i18next";

const metrics = [
  { key: "weight", fallback: "Weight", current: 64, target: 69, unit: "kg", direction: "up", icon: Scale },
  { key: "bmi", fallback: "BMI", current: 18.5, target: 22, unit: "", direction: "up", icon: Activity },
  { key: "bodyFat", fallback: "Body Fat", current: 20, target: 13, unit: "%", direction: "down", icon: Droplet },
] as const;

const SEGMENTS = 20;
const PERCENT_PER_SEGMENT = 100 / SEGMENTS;

export function BodyStatsCard() {
  const { t } = useTranslation();

  return (
    <div
      className="grid grid-cols-3 divide-x divide-white/15 overflow-hidden rounded-2xl border border-white/20 bg-gradient-to-r from-white/[0.16] via-white/[0.10] to-white/[0.06] shadow-xl shadow-black/20 backdrop-blur-2xl"
      aria-label={t("home.analysis.title", "Body metrics")}
    >
      {metrics.map(({ key, fallback, current, target, unit, direction, icon: Icon }) => {
        const progress = Math.min(100, Math.max(0, direction === "down" ? (target / current) * 100 : (current / target) * 100));
        const label = t(`home.analysis.${key}`, fallback);

        return (
          <div key={key} className="flex min-w-0 items-end gap-1 px-2 py-2 sm:gap-2 sm:px-3">
            <div className="flex min-w-0 flex-col">
              <div className="mb-1 flex size-5 items-center justify-center rounded-md bg-primary/20 text-primary-text">
                <Icon size={13} aria-hidden="true" />
              </div>
              <p className="truncate text-[10px] font-medium text-white/75">{label}</p>
              <p className="mt-1 whitespace-nowrap text-base font-semibold leading-none text-white sm:text-lg">
                {current}<span className="ml-0.5 text-[10px] font-normal text-white/70">{unit}</span>
              </p>
              <p className="mt-1 truncate text-[9px] text-white/60">/ {target}{unit}</p>
            </div>
            <div
              role="progressbar"
              aria-label={label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress)}
              tabIndex={0}
              className="group relative flex w-4 shrink-0 flex-col-reverse gap-px outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-5"
            >
              <span className="pointer-events-none absolute bottom-0 right-full z-20 mr-1.5 rounded-md border border-white/15 bg-[#08090b]/95 px-1.5 py-1 text-[10px] font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                {Math.round(progress)}%
              </span>
              {Array.from({ length: SEGMENTS }, (_, index) => {
                const fill = Math.min(100, Math.max(0, (progress - index * PERCENT_PER_SEGMENT) * (100 / PERCENT_PER_SEGMENT)));

                return (
                  <span key={index} aria-hidden="true" className="relative h-[3px] w-full overflow-hidden rounded-sm bg-white/15">
                    <span className="absolute inset-x-0 bottom-0 rounded-sm bg-primary" style={{ height: `${fill}%` }} />
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
