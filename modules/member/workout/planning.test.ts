import { test } from "node:test";
import assert from "node:assert/strict";
import { day } from "../classes/schedule";
import { blankPhase, distribute, estimate, recordedCalories, periods, sessionTargets } from "./planning";
import { parse, plan, status } from "./model";
import { daily } from "./tracking";
import { applySplits, weeklySplits } from "./workout-splits";

const start = parse("2027-01-01");
const goal = {
  name: "Test",
  start,
  end: start + 111 * day,
  baseline: { weight: 80, muscle: 30, fat: 25 },
  target: { weight: 70, muscle: 32, fat: 18 },
};
const phases = periods(start, goal.end, "count", 4).map((p) => blankPhase(p.start, p.end, "Test"));

test("phase lengths include both endpoints and cover the goal without gaps", () => {
  for (const mode of ["count", "duration"] as const) {
    const spans = periods(start, start + 89 * day, mode, mode === "count" ? 4 : 28);
    assert.deepEqual(
      spans.map((p) => 1 + (p.end - p.start) / day),
      mode === "count" ? [23, 23, 22, 22] : [28, 28, 28, 6],
    );
    spans.forEach((p, i) => assert.equal(p.start, i ? spans[i - 1].end + day : start));
  }
  assert.deepEqual(periods(start, start, "count", 2), []);
});

test("manual weight anchor redistributes remaining milestones without changing other metrics", () => {
  const plan = distribute(goal, phases);
  assert.deepEqual(
    plan.map((p) => p.weight),
    [77.5, 75, 72.5, 70],
  );
  plan[0].weight = 76;
  plan[0].manual = ["weight"];
  const updated = distribute(goal, plan);
  assert.deepEqual(
    updated.map((p) => p.weight),
    [76, 74, 72, 70],
  );
  assert.deepEqual(
    updated.map((p) => p.muscle),
    [30.5, 31, 31.5, 32],
  );
  assert.equal(phases[0].weight, 0);
});

test("kcal follow active seconds, exercise and weight, excluding breaks", () => {
  const set = { name: "Squat", kg: 30, reps: 10, rest: 60, done: false };
  const rows = [set, set, set];
  assert.deepEqual(estimate(rows, 80), { minutes: 4, kcal: 10 });
  assert.equal(estimate(rows, 0).kcal, 0);
  assert.equal(estimate([{ ...set, reps: 30, secondsPerRep: 6 }], 80).kcal, 20);
  assert.equal(estimate([{ ...set, name: "Bench Press", reps: 30 }], 80).kcal, 7);
  const p = blankPhase(start, start + day, "A");
  p.week[0] = rows;
  p.targets!.burn[0] = 120;
  assert.equal(sessionTargets(p, 80).burn[0], 120);
  p.targets!.autoBurn = [true];
  assert.equal(sessionTargets(p, 80).burn[0], 10);
  p.week[0] = [];
  assert.equal(sessionTargets(p, 80).burn[0], 0);
});

test("journal counts completed sets only and keeps a manually entered calorie value", () => {
  const set = { name: "Squat", reps: 30, kg: 0, done: false };
  const log = { rows: [set, { ...set, done: true }], minutes: 0, cardio: 0, finished: false };
  assert.equal(estimate(log.rows, 80).kcal, 20);
  assert.equal(recordedCalories(log, 80).burned, 10);
  assert.equal(recordedCalories({ ...log, burned: 65 }, 80).burned, 65);
});

test("weekly splits repeat from the phase start and match journal targets", () => {
  const p = blankPhase(start, start + 13 * day, "PPL");
  const phase = applySplits(p, p.targets!, weeklySplits[0].days);
  const journal = { phases: [phase], logs: {}, body: {} };
  for (let i = 0; i < 14; i++) {
    const date = start + i * day;
    const record = daily(journal, date);
    assert.equal(record.split, weeklySplits[0].days[i % 7]);
    assert.equal(record.training, record.split !== "rest");
    assert.equal(record.nutrition, record.training ? p.targets!.training : p.targets!.rest);
    assert.equal(status(journal, date, date), record.training ? "scheduled" : "rest");
  }
  assert.equal(daily(journal, start + 14 * day).split, "auto");
});

test("switching to rest only clears the selected day and leaves the source intact", () => {
  const p = blankPhase(start, start + 6 * day, "Test");
  const set = { name: "Squat", reps: 10, kg: 40, done: false };
  p.week[0] = [set];
  p.week[1] = [set];
  p.targets!.aerobic[0] = 20;
  p.targets!.duration[0] = 45;
  p.targets!.burn[0] = 130;
  const phase = applySplits(p, p.targets!, ["rest", "legs", "auto", "auto", "auto", "auto", "auto"]);
  assert.deepEqual(plan(phase, start), []);
  assert.deepEqual(plan(phase, start + day), [set]);
  assert.equal(phase.targets!.duration[0] + phase.targets!.aerobic[0] + phase.targets!.burn[0], 0);
  assert.equal(p.targets!.burn[0], 130);
  assert.deepEqual(plan(p, start), [set]);
});
