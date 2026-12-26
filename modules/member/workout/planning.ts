import { day } from "../classes/schedule";
import type { Body, Goal, Phase, Row, Targets, Log } from "./model";
import { energy } from "./tracking";

export const metrics = ["weight", "muscle", "fat", "waist"] as const;
export type Metric = (typeof metrics)[number];
export type Builder = {
  goal: Goal;
  phases: Phase[];
  index: number;
  step: number;
  weekday: number;
  mode: "count" | "duration";
  amount: number;
  editing: boolean;
  originalStart?: number;
  resumedAt?: number;
};

export const emptyPlan = (): Targets => ({
  training: { protein: 0, carbs: 0, fat: 0 },
  rest: { protein: 0, carbs: 0, fat: 0 },
  habits: { sleep: 0, water: 0, steps: 0, mobility: 0 },
  burn: Array(7).fill(0),
  duration: Array(7).fill(0),
  aerobic: Array(7).fill(0),
  increase: 0,
});

export function blankPhase(start: number, end: number, name: string): Phase {
  return {
    start,
    end,
    goal: name,
    weight: 0,
    fat: 0,
    muscle: 0,
    frequency: 0,
    adherence: 0,
    cardio: 0,
    exercise: "",
    record: 0,
    week: Array.from({ length: 7 }, () => []),
    targets: emptyPlan(),
  };
}

export function periods(start: number, end: number, mode: Builder["mode"], amount: number) {
  const days = 1 + (end - start) / day;
  if (!Number.isInteger(days) || days < 1 || !Number.isInteger(amount) || amount < 1) return [];
  const count = mode === "count" ? amount : Math.ceil(days / amount);
  if (count > days) return [];
  let cursor = start;
  return Array.from({ length: count }, (_, i) => {
    const length = mode === "duration" ? amount : Math.floor(days / count) + Number(i < days % count);
    const from = cursor;
    cursor += length * day;
    return { start: from, end: Math.min(cursor - day, end) };
  });
}

// Manual milestones become anchors for the adjacent automatic milestones.
export function distribute(goal: Goal, phases: Phase[], locked = 0, keys: readonly Metric[] = metrics) {
  const result = phases.map((p) => ({ ...p }));
  for (const key of keys) {
    let first = locked;
    let value = (locked ? result[locked - 1][key] : 0) || goal.baseline[key] || 0;
    for (let i = locked; i < result.length; i++) {
      const fixed = result[i].manual?.includes(key);
      if (!fixed && i < result.length - 1) continue;
      const target = (fixed ? result[i][key] : goal.target[key]) || 0;
      const lengths = result.slice(first, i + 1).map((p) => 1 + (p.end - p.start) / day);
      const total = lengths.reduce((a, b) => a + b, 0);
      let elapsed = 0;
      for (let n = first; n <= i; n++) {
        elapsed += lengths[n - first];
        if (n === i) result[n][key] = target;
        else
          result[n][key] =
            value && target ? Number((value + ((target - value) * elapsed) / total).toFixed(2)) : 0;
      }
      first = i + 1;
      value = target;
    }
  }
  return result;
}

// 2024 Adult Compendium, 02052 and 02054. Other resistance movements
// use the mixed-exercise value. MET × kg × active hours excludes rest.
export function estimate(rows: Row[], weight: number) {
  let seconds = 0,
    metSeconds = 0;
  for (const row of rows) {
    const work = row.reps * (row.secondsPerRep ?? 3);
    const met = /\b(squats?|deadlifts?)\b/i.test(row.name) ? 5 : 3.5;
    seconds += work;
    metSeconds += met * work;
  }
  const rest = rows.slice(0, -1).reduce((sum, row) => sum + (row.rest ?? 0), 0);
  return {
    minutes: Math.ceil((seconds + rest) / 60),
    kcal: weight > 0 ? Math.round((weight * metSeconds) / 3600) : 0,
  };
}

export function recordedCalories(log: Log, weight: number): Log {
  if (!weight || (log.burned != null && !log.estimatedBurn)) return log;
  const completed = log.rows.filter((row) => row.done && !row.skipped);
  return { ...log, burned: estimate(completed, weight).kcal, estimatedBurn: true };
}

export function sessionTargets(p: Phase, weight: number) {
  const t = p.targets ?? emptyPlan();
  const estimates = p.week.map((rows) => estimate(rows, weight));
  return {
    ...t,
    burn: t.burn.map((v, i) => (t.autoBurn?.[i] ? estimates[i].kcal : v)),
    duration: t.duration.map((v, i) => (t.autoTime?.[i] ? estimates[i].minutes + t.aerobic[i] : v)),
  };
}

export function progress(p: Phase) {
  const t = p.targets ?? emptyPlan();
  const week = p.week.slice(0, 1 + (p.end - p.start) / day);
  return [
    week.some((rows, i) => rows.length > 0 || t.aerobic[i] > 0) &&
      week.every((_, i) => t.aerobic[i] <= t.duration[i]) &&
      Boolean(p.exercise.trim()) === Boolean(p.record),
    energy(t.training) > 0 && energy(t.rest) > 0,
    Object.entries(t.habits).some(
      ([key, v]) => v > 0 && (t.schedule?.[key] ?? [0]).some((i) => i < week.length),
    ),
  ];
}

export function validMetrics(body: Body, target: Body) {
  return metrics.some((k) => target[k]) && metrics.every((k) => !target[k] || body[k]);
}
