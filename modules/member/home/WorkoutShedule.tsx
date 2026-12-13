"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, Circle } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DailySummary } from "./components/DailySummary";

/* 🔥 MOCK DATA */
type Exercise = {
  name: string;
  sets: number;
  reps: number;
  weight: number;
  completedSets: number;
};

const initialExercises: Exercise[] = [
  { name: "Squat", sets: 4, reps: 10, weight: 80, completedSets: 4 },
  { name: "Leg Press", sets: 3, reps: 12, weight: 120, completedSets: 3 },
  { name: "Lunges", sets: 3, reps: 10, weight: 20, completedSets: 0 },
  { name: "Leg Curl", sets: 3, reps: 12, weight: 40, completedSets: 0 },
  { name: "Calf Raise", sets: 4, reps: 15, weight: 30, completedSets: 0 },
  { name: "Hip Thrust", sets: 3, reps: 10, weight: 70, completedSets: 0 },
  { name: "Plank", sets: 3, reps: 60, weight: 0, completedSets: 0 },
];

export function WorkoutSchedule() {
  const [exercises, setExercises] = useState(initialExercises);
  const [cardioMinutes, setCardioMinutes] = useState(30);
  const { t } = useTranslation();

  const updateExercise = (index: number, updated: Exercise) => {
    setExercises((current) =>
      current.map((exercise, exerciseIndex) =>
        exerciseIndex === index ? updated : exercise,
      ),
    );
  };

  const doneCount = exercises.filter((e) => e.completedSets === e.sets).length;
  const progress = (doneCount / exercises.length) * 100;
  const completedSets = exercises.reduce((total, exercise) => total + exercise.completedSets, 0);
  const totalSets = exercises.reduce((total, exercise) => total + exercise.sets, 0);

  return (
    <Card className="h-[650px] min-h-0 min-w-0 gap-0 overflow-hidden border border-primary/5 bg-card/75 py-0 shadow-[0_20px_60px_rgba(0,0,0,0.1)] backdrop-blur-2xl">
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
            {exercises.map((ex, i) => (
              <ExerciseItem
                key={i}
                exercise={ex}
                onUpdate={(updated) => updateExercise(i, updated)}
              />
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

function ExerciseItem({
  exercise,
  onUpdate,
}: {
  exercise: Exercise;
  onUpdate: (updated: Exercise) => void;
}) {
  const isDone = exercise.completedSets === exercise.sets;

  const handleLog = () => {
    if (exercise.completedSets < exercise.sets) {
      onUpdate({
        ...exercise,
        completedSets: exercise.completedSets + 1,
      });
    }
  };

  return (
    <div
      className={`flex items-center justify-between px-3 py-1.5 rounded-xl border transition ${
        isDone ? "bg-success/10 border-success/30" : "hover:bg-muted"
      }`}
    >
      <div>
        <p className="font-medium text-sm">{exercise.name}</p>
        <p className="text-xs text-muted-foreground">
          {exercise.sets} × {exercise.reps} •{" "}
          {exercise.weight > 0 ? `${exercise.weight}kg` : "Bodyweight"}
        </p>
      </div>

      {/* RIGHT */}
      <div className="flex items-center gap-3 justify-between">
        <div className="flex items-center gap-1 flex-1">
          {Array.from({ length: exercise.sets }).map((_, i) => {
            const done = i < exercise.completedSets;

            const Icon = done ? CheckCircle2 : Circle;

            return (
              <Icon
                key={i}
                className={`w-5 h-5 ${
                  done ? "text-success" : "text-muted-foreground/40"
                }`}
              />
            );
          })}
        </div>

        <div className="w-11">
          {!isDone && (
            <Button
              size="sm"
              variant={isDone ? "secondary" : "default"}
              onClick={handleLog}
            >
              Log
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
