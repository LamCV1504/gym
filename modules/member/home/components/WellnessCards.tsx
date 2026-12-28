"use client";

import {
  Activity,
  Droplets,
  Footprints,
  Moon,
  StretchHorizontal,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import Link from "@/components/layout/member-link";
import { useJournal } from "../../workout/use-journal";
import {
  daily,
  units,
  energy,
  macroEnergy,
  nutrients as macroKeys,
} from "../../workout/tracking";

const macroColors = { protein: "#38bdf8", carbs: "#eab308", fat: "#a78bfa" };
const habitStyles = {
  sleep: { icon: Moon, color: "#a78bfa" },
  water: { icon: Droplets, color: "#38bdf8" },
  steps: { icon: Footprints, color: "#2dd4bf" },
  mobility: { icon: StretchHorizontal, color: "#f59e0b" },
};

type Ring = { ratio: number; color: string };

function Gauge({
  rings,
  value,
  caption,
}: {
  rings: Ring[];
  value: string;
  caption: string;
}) {
  const stroke = rings.length === 1 ? 6 : 4.5;
  return (
    <div className="relative grid aspect-square w-full place-items-center text-center tabular-nums">
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="absolute inset-0 size-full -rotate-90 filter-none"
      >
        {rings.map(({ ratio, color }, i) => (
          <g key={i} fill="none" stroke={color} strokeWidth={stroke}>
            <circle cx="50" cy="50" r={46 - i * 6.5} opacity=".14" />
            <circle
              cx="50"
              cy="50"
              r={46 - i * 6.5}
              pathLength="100"
              strokeLinecap="round"
              strokeDasharray={`${Math.min(1, ratio) * 100} 100`}
            />
          </g>
        ))}
      </svg>
      <div>
        <strong className="block text-sm leading-tight @min-[18rem]:text-base">
          {value}
        </strong>
        <span className="block text-[9px] text-muted-foreground">
          {caption}
        </span>
      </div>
    </div>
  );
}

const panel = "@container flex min-w-0 flex-col gap-1 rounded-2xl px-3 py-2.5";
const heading =
  "text-[10px] font-semibold uppercase tracking-wider text-foreground/75 @min-[10rem]:text-[11px]";
const content =
  "flex flex-1 flex-col justify-between gap-1 text-[10px] tabular-nums @min-[10rem]:text-[11px] @min-[15rem]:text-xs";
const arc = "M 16 100 A 84 84 0 0 1 184 100";

export function WellnessCards() {
  const { t, i18n } = useTranslation();
  const format = new Intl.NumberFormat(i18n.language, {
    maximumFractionDigits: 2,
  });
  const { data, today } = useJournal(true);
  const record = data && daily(data, today);
  const empty = { protein: 0, carbs: 0, fat: 0 };
  const dailyMacroTargets = record?.nutrition ?? empty;
  const macros = record?.macros ?? empty;
  const calories = macroEnergy(macros),
    targets = macroEnergy(dailyMacroTargets);
  const caloriesIn = energy(macros),
    calorieTarget = energy(dailyMacroTargets);
  const logged = !!record?.meals.length;
  const actual = (n: number) => (logged ? format.format(n) : "—");
  const scale = Math.max(calorieTarget, 1);
  const habits = record?.visibleHabits.length
    ? record.visibleHabits
    : Object.entries(units).map(([key, unit]) => ({
        key,
        unit,
        target: 0,
        value: record?.values[key],
      }));
  const styleFor = (key: string) =>
    Object.hasOwn(habitStyles, key)
      ? habitStyles[key as keyof typeof habitStyles]
      : { icon: Activity, color: habitStyles.steps.color };
  const rings = habits
    .slice(0, 4)
    .map(({ key, value, target }) => ({
      color: styleFor(key).color,
      ratio: target ? Math.min(1, (value ?? 0) / target) : 0,
    }));
  const score =
    record?.habitScore == null ? "—" : Math.round(record.habitScore * 100);

  return (
    <div data-wellness className="grid grid-cols-2 gap-3">
      <section data-surface="clear" className={panel}>
        <h2 className={heading}>{t("home.daily.nutrition")}</h2>
        <div className={content}>
          <svg
            viewBox="0 0 200 110"
            className="m-auto w-full max-w-40 filter-none"
            role="img"
            aria-label={`${actual(caloriesIn)} / ${calorieTarget ? format.format(calorieTarget) : "—"} kcal`}
          >
            {macroKeys.map((key, i) => {
              const start =
                macroKeys.slice(0, i).reduce((sum, k) => sum + targets[k], 0) /
                scale;
              const share = targets[key] / scale;
              const length = Math.max(0, share * 100 - 1);
              const progress = Math.min(
                1,
                calories[key] / Math.max(1, targets[key]),
              );
              const angle = Math.PI * (start + share / 2);
              return (
                <g key={key}>
                  <title>
                    {t(`home.daily.${key}`)} · {actual(calories[key])} /{" "}
                    {format.format(targets[key])} kcal
                  </title>
                  <g
                    fill="none"
                    stroke={macroColors[key]}
                    strokeWidth="28"
                    strokeDashoffset={-start * 100 - 0.5}
                  >
                    <path
                      d={arc}
                      pathLength="100"
                      strokeDasharray={`${length} 100`}
                      opacity=".25"
                    />
                    <path
                      d={arc}
                      pathLength="100"
                      strokeDasharray={`${length * progress} 100`}
                    />
                  </g>
                  {share >= 0.16 && (
                    <text
                      x={100 - 84 * Math.cos(angle)}
                      y={100 - 84 * Math.sin(angle)}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="14"
                      fontWeight="700"
                      fill={progress > 0.7 ? "#101115" : "currentColor"}
                    >
                      {actual(calories[key])}
                    </text>
                  )}
                </g>
              );
            })}
            <g fill="currentColor" textAnchor="middle">
              <text x="100" y="81" fontSize="27" fontWeight="700">
                {actual(caloriesIn)}
              </text>
              <text x="100" y="101" fontSize="13" opacity=".75">
                / {calorieTarget ? format.format(calorieTarget) : "—"} kcal
              </text>
            </g>
          </svg>
          <dl className="space-y-1 leading-tight">
            {macroKeys.map((key) => (
              <div
                key={key}
                className="flex flex-wrap items-center justify-between gap-x-1"
              >
                <dt className="flex items-center gap-1">
                  <span
                    className="size-2 rounded-full"
                    style={{ background: macroColors[key] }}
                  />
                  {t(`home.daily.${key}`)}
                </dt>
                <dd className="font-medium">
                  {actual(macros[key])}
                  <span className="text-muted-foreground">
                    /
                    {record?.nutrition
                      ? format.format(dailyMacroTargets[key])
                      : "—"}
                    g
                  </span>
                  <span className="sr-only">{actual(calories[key])} kcal</span>
                </dd>
                <dd className="w-full text-right text-muted-foreground">
                  {logged &&
                    record?.nutrition &&
                    t(
                      macros[key] > dailyMacroTargets[key]
                        ? "home.daily.over"
                        : "home.daily.left",
                      {
                        amount: format.format(
                          Math.abs(dailyMacroTargets[key] - macros[key]),
                        ),
                      },
                    )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <section data-surface="clear" className={panel}>
        <h2 className={heading}>{t("home.daily.habits")}</h2>
        <div className={content}>
          <div className="m-auto w-full max-w-28">
            <Gauge rings={rings} value={String(score)} caption="/ 100" />
          </div>
          <dl className="grid grid-cols-2 gap-x-1 gap-y-1 text-center leading-tight">
            {habits.map(({ key, value, target, unit }) => {
              const { icon: Icon, color } = styleFor(key);
              return (
                <div key={key} className="min-w-0">
                  <dt className="flex items-center justify-center gap-1">
                    <Icon
                      size={13}
                      color={color}
                      className="hidden @min-[10rem]:block"
                      aria-hidden="true"
                    />
                    {Object.hasOwn(units, key) ? t(`home.daily.${key}`) : key}
                  </dt>
                  <dd className="font-medium">
                    {value == null ? "—" : format.format(value)}
                    <span className="text-muted-foreground">
                      /{!target ? "—" : format.format(target)}
                      {unit}
                    </span>
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      </section>
    </div>
  );
}
