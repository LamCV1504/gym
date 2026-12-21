"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { DailySummary } from "./components/DailySummary";
import { ExerciseThumbnail, type ExerciseKey } from "./components/ExerciseThumbnail";
import styles from "./components/ExerciseProgressCard.module.css";

/* 🔥 MOCK DATA */
type Muscle = "quads" | "glutes" | "hamstrings" | "calves" | "core";

type Exercise = {
  key: ExerciseKey;
  name: string;
  muscles: Muscle[];
  sets: number;
  reps: number;
  weight: number;
  completedSets: number;
};

const initialExercises: Exercise[] = [
  { key: "squat", name: "Squat", muscles: ["quads", "glutes"], sets: 4, reps: 10, weight: 80, completedSets: 4 },
  { key: "legPress", name: "Leg Press", muscles: ["quads"], sets: 3, reps: 12, weight: 120, completedSets: 3 },
  { key: "lunges", name: "Lunges", muscles: ["quads", "glutes"], sets: 3, reps: 10, weight: 20, completedSets: 0 },
  { key: "legCurl", name: "Leg Curl", muscles: ["hamstrings"], sets: 3, reps: 12, weight: 40, completedSets: 0 },
  { key: "calfRaise", name: "Calf Raise", muscles: ["calves"], sets: 4, reps: 15, weight: 30, completedSets: 0 },
  { key: "hipThrust", name: "Hip Thrust", muscles: ["glutes"], sets: 3, reps: 10, weight: 70, completedSets: 0 },
  { key: "plank", name: "Plank", muscles: ["core"], sets: 3, reps: 60, weight: 0, completedSets: 0 },
];

export function WorkoutSchedule() {
  const [exercises, setExercises] = useState(initialExercises);
  const [cardioMinutes, setCardioMinutes] = useState(30);
  const [openExercise, setOpenExercise] = useState<ExerciseKey | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<ExerciseKey | null>(null);
  const { t } = useTranslation();

  const logSet = (key: ExerciseKey) => {
    setExercises((current) =>
      current.map((exercise) =>
        exercise.key === key && exercise.completedSets < exercise.sets
          ? { ...exercise, completedSets: exercise.completedSets + 1 }
          : exercise,
      ),
    );
  };

  const unfinished = exercises.filter((exercise) => exercise.completedSets < exercise.sets);
  const activeExercise = unfinished.find((exercise) => exercise.key === selectedExercise) ?? unfinished[0];
  const doneCount = exercises.filter((e) => e.completedSets === e.sets).length;
  const progress = (doneCount / exercises.length) * 100;
  const completedSets = exercises.reduce((total, exercise) => total + exercise.completedSets, 0);
  const totalSets = exercises.reduce((total, exercise) => total + exercise.sets, 0);

  return (
    <Card data-home-highlight className="relative h-[650px] min-h-0 min-w-0 gap-0 overflow-hidden border border-primary/5 bg-card/75 py-0 shadow-[0_20px_60px_rgba(0,0,0,0.1)] backdrop-blur-2xl">
      <DailySummary completedSets={completedSets} totalSets={totalSets} cardioMinutes={cardioMinutes} onCardioMinutesChange={setCardioMinutes} />
      <div className="flex items-center justify-between border-b border-border/70 px-5 py-4 sm:px-6">
        <div>
          <h2 className="font-semibold text-base">{t("home.workout.title", "Today's workout")}</h2>
          <p className="text-xs text-muted-foreground">Leg Day • 7 exercises</p>
        </div>

        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary-text">{completedSets}/{totalSets} {t("home.workout.sets", "sets")}</span>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden min-h-0">
        <div className="px-5 py-3 space-y-1 sm:px-6">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Progress</span>
            <span>
              {doneCount}/{exercises.length}
            </span>
          </div>
          <Progress value={progress} />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 sm:px-6">
          <div className="space-y-2">
            {exercises.map((exercise) => (
              <ExerciseProgressCard
                key={exercise.key}
                exercise={exercise}
                active={activeExercise?.key === exercise.key}
                open={openExercise === exercise.key}
                onToggle={() => {
                  setOpenExercise(openExercise === exercise.key ? null : exercise.key);
                  if (openExercise !== exercise.key && exercise.completedSets < exercise.sets) {
                    setSelectedExercise(exercise.key);
                  }
                }}
                onLog={() => logSet(exercise.key)}
              />
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

function ExerciseProgressCard({
  exercise,
  active,
  open,
  onToggle,
  onLog,
}: {
  exercise: Exercise;
  active: boolean;
  open: boolean;
  onToggle: () => void;
  onLog: () => void;
}) {
  const { t, i18n } = useTranslation();
  const detailsId = useId();
  const { key, name, sets, completedSets, muscles, reps, weight } = exercise;
  const percentage = new Intl.NumberFormat(i18n.language, { style: "percent" }).format(completedSets / sets);

  return (
    <article className={styles.card} data-active={active}>
      <Button variant="custom"
        type="button"
        aria-expanded={open}
        aria-controls={detailsId}
        onClick={onToggle}
        className="grid min-h-21 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl p-2 text-left hover:bg-foreground/4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
      >
        <ExerciseThumbnail name={key} />
        <span className="grid min-w-0 gap-0.5">
          <span className="text-sm leading-tight font-semibold wrap-anywhere">{name}</span>
          <span className="grid grid-cols-[minmax(0,4fr)_minmax(0,3fr)] items-center gap-2">
            <span className="flex min-w-0 flex-wrap gap-x-1 gap-y-0.5">
              {muscles.map((muscle) => (
                <span
                  key={muscle}
                  data-family={muscle === "core" ? "core" : "legs"}
                  className={`${styles.muscle} max-w-full rounded px-1 text-[10px] leading-3.5 font-medium wrap-anywhere`}
                >
                  {t(`home.workout.muscles.${muscle}`)}
                </span>
              ))}
            </span>
            <span aria-hidden="true" className="flex min-w-0 gap-0.5">
              {Array.from({ length: sets }, (_, index) => {
                const tone = index < completedSets
                  ? "bg-success"
                  : active && index === completedSets
                    ? "bg-primary"
                    : "bg-muted-foreground/20";

                return <span key={index} className={`h-1.5 min-w-0 flex-1 rounded-full ${tone}`} />;
              })}
            </span>
          </span>
          <span className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-[10px] leading-4 text-muted-foreground tabular-nums">
            <span className="wrap-anywhere">{t("home.workout.setsDone", { done: completedSets, total: sets })}</span>
            <span className="text-right">{percentage}</span>
          </span>
        </span>
        <ChevronDown
          size={15}
          aria-hidden="true"
          className={`text-muted-foreground motion-safe:transition-transform ${open ? "rotate-180" : ""}`}
        />
      </Button>
      <div id={detailsId} hidden={!open} className="border-t px-3 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {sets} × {reps} • {weight > 0 ? `${weight}kg` : t("home.workout.bodyweight")}
          </p>
          {completedSets < sets && (
            <Button type="button" size="sm" onClick={onLog}>
              {t("home.workout.logSet")}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
