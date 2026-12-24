import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { coaching, PlanError } from "./coaching-store";
import { day, midnight } from "../modules/member/classes/schedule";
import { blankPhase } from "../modules/member/workout/planning";
import { emptyJournal, withCoaching } from "../modules/member/workout/coaching";
import { linkDay, phaseAt } from "../modules/member/workout/model";
import { daily, trainingProgress } from "../modules/member/workout/tracking";

const trainer = { id: "member-pt", name: "PT", phone: "", role: "trainer" as const, avatar: "" };
const member = { ...trainer, id: "member-user", name: "Client", role: "member" as const };
const today = midnight(Date.now());
const fixture = () => {
  const p = blankPhase(today, today + 6 * day, "Week 1");
  p.week[0] = ["Squat", "Squat", "Leg Press"].map((name) => ({ name, kg: 10, reps: 10, done: false }));
  p.targets!.training.protein = p.targets!.rest.protein = 100;
  p.targets!.habits.sleep = 8;
  const baseline = { weight: 80, muscle: 30, fat: 20 };
  const goal = {
    name: "Test",
    start: today,
    end: today + 13 * day,
    baseline,
    target: { ...baseline, weight: 75 },
  };
  return { goal, phases: [p, { ...p, start: today + 7 * day, end: goal.end, goal: "Week 2" }] };
};
test("PT authoring, consent, revision isolation and revocation", () => {
  process.env.WORKOUT_DB_DIR = mkdtempSync(join(tmpdir(), "gym-pt-test-"));
  const { code } = coaching(trainer, { action: "invite", expires: today + day });
  const {
    assignments: [a],
  } = coaching(member, { action: "join", code });
  assert.throws(() => coaching(member, { action: "join", code }), PlanError);
  const plan = fixture();
  const submit = { action: "submit", plan, assignment: a.id };
  assert.throws(() => coaching({ ...trainer, id: "member-other" }, submit), PlanError);
  assert.throws(() => coaching(member, submit), PlanError);
  const {
    plans: [sent],
  } = coaching(trainer, submit);
  const { id, version } = sent;
  assert.equal(phaseAt(withCoaching(emptyJournal(), coaching(member).plans, today), today), undefined);
  assert.throws(() => coaching(trainer, { action: "accept", id, version }), PlanError);
  const change = coaching(member, { action: "changes", id, version, text: "Please adjust" }).plans[0];
  assert.throws(() => coaching(member, { action: "accept", id, version }), PlanError);
  const again = coaching(trainer, { ...submit, id, version: change.version }).plans[0];
  const approved = coaching(member, { action: "accept", id, version: again.version }).plans[0];
  const journal = withCoaching(emptyJournal(), [approved], today);
  assert.equal(phaseAt(journal, today)?.goalId, id);
  const updated = structuredClone(approved.approved!);
  updated.phases[0].goal = "Changed";
  assert.throws(
    () => coaching(trainer, { ...submit, id, version: approved.version, plan: updated }),
    PlanError,
  );
  updated.phases[0].goal = "Week 1";
  updated.phases[1].goal = "Modified";
  const pending = coaching(trainer, { ...submit, id, version: approved.version, plan: updated }).plans[0];
  assert.equal(pending.approved?.phases[1].goal, "Week 2");
  const accepted = coaching(member, { action: "accept", id, version: pending.version }).plans[0];
  assert.equal(accepted.approved?.phases[1].goal, "Modified");
  assert.throws(() => coaching(member, { action: "complete", id, version: accepted.version }), PlanError);
  const data = linkDay(journal, today);
  const logs = { rows: [], minutes: 15, cardio: 15, finished: true };
  data.logs[today] = logs;
  data.logs[today - day] = logs;
  assert.throws(() => coaching(trainer, { action: "share", id, actuals: data }), PlanError);
  coaching(member, { action: "share", id, actuals: data });
  assert.deepEqual(Object.keys(coaching(trainer).plans[0].actuals!.logs), [String(today)]);
  coaching(member, { action: "disconnect", assignment: a.id });
  assert.equal(coaching(trainer).plans.length, 0);
  assert.throws(
    () => coaching(trainer, { action: "feedback", id, text: "No access", version: accepted.version }),
    PlanError,
  );
  assert.equal(coaching(member).plans[0].approved?.goal.id, id);
});
test("unlogged targets score zero and one finished set counts one planned exercise", () => {
  const j = { ...emptyJournal(), ...fixture() };
  assert.equal(daily(j, today).macroScore, 0);
  assert.equal(daily(j, today).habitScore, 0);
  j.logs[today] = {
    minutes: 0,
    cardio: 0,
    finished: true,
    rows: j.phases[0].week[0].map((r, i) => ({ ...r, done: i === 0 })),
  };
  assert.equal(trainingProgress(j, today).score, 0.5);
  j.logs[today].rows.push({ name: "Leg Press", plannedExerciseId: null, done: true, reps: 10, kg: 10 });
  assert.equal(trainingProgress(j, today).score, 0.5);
});

test("private templates, overlap protection and stopping an expired assignment", () => {
  process.env.WORKOUT_DB_DIR = mkdtempSync(join(tmpdir(), "gym-pt-test-"));
  const { code } = coaching(trainer, { action: "invite", expires: today + day });
  const {
    assignments: [a],
  } = coaching(member, { action: "join", code });
  const submit = { action: "submit", plan: fixture(), assignment: a.id };
  const {
    plans: [{ id, version }],
  } = coaching(trainer, submit);
  const accepted = coaching(member, { action: "accept", id, version }).plans[0];
  const second = coaching(trainer, submit).plans.find((r) => r.id !== id)!;
  assert.throws(
    () => coaching(member, { action: "accept", id: second.id, version: second.version }),
    PlanError,
  );
  const save = { action: "template", text: "Push", id };
  assert.throws(() => coaching(member, save), PlanError);
  const template = coaching(trainer, save).templates![0];
  assert.equal(template.plan.goal.memberId, undefined);
  assert.equal(template.plan.goal.baseline.weight, 0);
  assert.equal(template.plan.phases[0].week[0][0].kg, 0);
  assert.equal(coaching({ ...trainer, id: "member-else" }).templates?.length, 0);
  const stop = { action: "retire", id, version: accepted.version };
  assert.throws(() => coaching(member, stop), PlanError);
  coaching(member, { action: "disconnect", assignment: a.id });
  const result = coaching(member, stop);
  const journal = withCoaching(emptyJournal(), result.plans, today);
  assert.equal(journal.goal, undefined);
  assert.equal(phaseAt(journal, today)?.goalId, id);
  assert.equal(phaseAt(journal, today + day), undefined);
  assert.equal(result.plans[0].approved!.phases.length, 2);
});

test("preexisting records stay unlinked until explicit selection", () => {
  const plan = fixture();
  const p = { ...plan.phases[0], id: "phase", goalId: "goal" };
  const j = { ...emptyJournal(), phases: [p] };
  j.logs[today] = { minutes: 10, cardio: 0, rows: [], finished: false };
  assert.equal(phaseAt(j, today), undefined);
  assert.equal(phaseAt(linkDay(j, today, null), today), undefined);
  assert.equal(phaseAt(linkDay(j, today, p), today)?.goalId, "goal");
});
