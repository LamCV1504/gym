"use client";

import { BicepsFlexed, Droplets, Ruler, Weight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Hint } from "@/components/ui/tooltip";
import styles from "./GoalMetrics.module.css";

import type {goalStats} from "../../../workout/tracking";

const definitions = {
  weight: { key:"weight", icon:Weight, unit:"kg" },
  muscle: { key:"smm", icon:BicepsFlexed, unit:"kg" },
  fat: { key:"bodyFat", icon:Droplets, unit:"%" },
  waist: { key:"waist", icon:Ruler, unit:"cm" },
};

export function GoalMetrics({stats}:{stats:NonNullable<ReturnType<typeof goalStats>>}) {
  const displayed=stats.metrics.map(m=>({...m,...definitions[m.key]}));
  const { t, i18n } = useTranslation();
  const format = new Intl.NumberFormat(i18n.language);
  const percent = new Intl.NumberFormat(i18n.language, { style: "percent" });

  return (
    <div role="group" aria-label={t("home.hero.goalRadar")}
      className="grid w-[50%] min-w-[min(100%,15rem)] flex-1 grid-cols-5">
      {displayed.map(({ key, icon: Icon, date, current, target, unit, ratio }, index) => {
        const detail = `${t(`home.analysis.${key}`)}: ${date==null?"—":format.format(current)} / ${format.format(target)}${unit} · ${percent.format(ratio)}`;
        return (
          <Hint key={key} text={detail}>
            <div role="img" tabIndex={0} aria-label={detail}
              className={`${styles.metric} flex min-w-0 cursor-help flex-col items-center gap-2 rounded-md focus-visible:outline-primary`}>
              <div className={styles.track} style={{ animationDelay: `${index * 90}ms` }}>
                <span className={styles.value} style={{ bottom: `${ratio * 100}%` }}>
                  {date==null?"—":format.format(current)}
                </span>
                <div className={styles.fill}
                  style={{ height: `${ratio * 100}%` }} />
              </div>
              <Icon aria-hidden="true" className="size-4" />
            </div>
          </Hint>
        );
      })}
    </div>
  );
}
