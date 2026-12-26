import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { activatePTService, coaching, PlanError } from "./coaching-store";
import { day, midnight } from "../modules/member/classes/schedule";
import { blankPhase } from "../modules/member/workout/planning";
import {
  emptyJournal,
  withCoaching,
  personalOnly,
  copyPlan,
  identify,
} from "../modules/member/workout/coaching";
import { linkDay, phaseAt } from "../modules/member/workout/model";
import { daily, trainingProgress } from "../modules/member/workout/tracking";

const trainer = { id: "2", name: "PT", phone: "", role: "trainer" as const, avatar: "" };
const member = { ...trainer, id: "3", name: "Client", role: "member" as const };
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
test("PT authoring, consent, revision isolation and expiry", (t) => {
  process.env.WORKOUT_DB_DIR = mkdtempSync(join(tmpdir(), "gym-pt-test-"));
  const contract = { action: "purchasePT", memberId: member.id, product: "PT 1:1", id: trainer.id, pass: "demo" };
  const {
    assignments: [a],
  } = coaching(member, contract);
  assert.equal(coaching(member, contract).assignments[0].id, a.id);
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
  assert.throws(() => coaching(member, { action: "disconnect", assignment: a.id }), PlanError);
  t.mock.method(Date, "now", () => a.expires + 1);
  assert.equal(coaching(trainer).plans[0].retired, true);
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

test("private templates, overlap protection and stopping an expired assignment", (t) => {
  process.env.WORKOUT_DB_DIR = mkdtempSync(join(tmpdir(), "gym-pt-test-"));
  const contract = { action: "purchasePT", memberId: member.id, product: "PT 1:1", id: trainer.id, pass: "demo" };
  const {
    assignments: [a],
  } = coaching(member, contract);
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
  assert.throws(() => coaching(member, { action: "disconnect", assignment: a.id }), PlanError);
  t.mock.method(Date, "now", () => a.expires + 1);
  const result = coaching(member);
  const journal = withCoaching(emptyJournal(), result.plans, today);
  assert.equal(journal.goal, undefined);
  assert.equal(phaseAt(journal, today)?.goalId, id);
  assert.equal(phaseAt(journal, midnight(a.expires) + day), undefined);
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

test("a future plan pauses a personal phase only on activation, preserving past logs and split order", () => {
  const personal = identify(fixture(), "self", () => crypto.randomUUID());
  personal.phases[0].splits = ["push", "pull", "legs", "rest", "upper", "lower", "rest"];
  const raw = { ...emptyJournal(), ...personal };
  const start = today + 2 * day;
  const approved = identify(copyPlan(fixture(), start), "pt", () => crypto.randomUUID());
  approved.goal.source = "TRAINER";
  const r = { id: "pt", approved, version: 1, assignment: "contract", reviews: {}, messages: [] };
  const before = withCoaching(raw, [r], today);
  assert.equal(before.paused, undefined);
  assert.equal(phaseAt(before, today)?.goalId, "self");
  const current = withCoaching(raw, [r], start);
  assert.equal(current.goal?.id, "pt");
  assert.equal(phaseAt(current, today + day)?.goalId, "self");
  assert.equal(phaseAt(current, start)?.goalId, "pt");
  assert.equal(current.paused?.phases[0].splits?.[0], "legs");
  const saved = personalOnly(linkDay(current, start), raw, [r]);
  assert.deepEqual(saved.phases, raw.phases);
  assert.equal(saved.links?.[start].goalId, "pt");
  const expired = withCoaching(saved, [{ ...r, retired: true, closed: start + day }], start + 2 * day);
  assert.equal(expired.goal, undefined);
  assert.equal(phaseAt(expired, start + 2 * day), undefined);
  assert.equal(expired.paused?.since, start);
  const resumed = copyPlan(expired.paused!, start + 2 * day);
  assert.equal(resumed.phases[0].end - resumed.phases[0].start, 4 * day);
  assert.equal(resumed.phases[0].goalId, undefined);
  assert.equal(resumed.goal.trainerId, undefined);
  const next = identify(resumed, "resumed", () => crypto.randomUUID());
  const persisted = personalOnly(
    { ...expired, goal: next.goal, paused: undefined, phases: [...expired.phases, ...next.phases] },
    saved,
    [{ ...r, retired: true, closed: start + day }],
  );
  const reopened = withCoaching(persisted, [{ ...r, retired: true, closed: start + day }], start + 2 * day);
  assert.equal(reopened.paused, undefined);
  assert.equal(reopened.goal?.id, "resumed");
  assert.equal(phaseAt(reopened, start + 2 * day)?.goalId, "resumed");
  assert.equal(phaseAt(reopened, start)?.goalId, "pt");
  assert.equal(phaseAt(reopened, today)?.goalId, "self");
});

test("expiry archives on both sides and does not authorize new journal writes", (t) => {
  process.env.WORKOUT_DB_DIR = mkdtempSync(join(tmpdir(), "gym-pt-test-"));
  const clock = t.mock.method(Date, "now", () => today + 1);
  const a = coaching(member, { action: "purchasePT", memberId: member.id, product: "PT 1:1", pass: "A", id: trainer.id })
    .assignments[0];
  const sent = coaching(trainer, { action: "submit", plan: fixture(), assignment: a.id }).plans[0];
  const r = coaching(member, { action: "accept", id: sent.id, version: sent.version }).plans[0];
  assert.equal(r.approved?.goal.ptContractId, a.id);
  clock.mock.mockImplementation(() => today + 91 * day);
  const old = coaching(trainer).plans[0];
  assert.equal(old.closed, today + 90 * day);
  assert.equal(old.retired, true);
  assert.equal(coaching(member).plans[0].closed, today + 90 * day);
  assert.throws(
    () => coaching(member, { action: "share", id: r.id, actuals: { ...emptyJournal(), links: {} } }),
    PlanError,
  );
  assert.throws(
    () => coaching(trainer, { action: "submit", id: r.id, version: old.version, plan: fixture() }),
    PlanError,
  );
  assert.equal(coaching({ ...trainer, id: "other" }).plans.length, 0);
});

test("demo checkout is idempotent and renewal keeps the same contract", () => {
  process.env.WORKOUT_DB_DIR = mkdtempSync(join(tmpdir(), "gym-pt-test-"));
  const order = { action: "purchasePT", memberId: member.id, product: "PT Group", pass: "order1", id: trainer.id };
  for (const invalid of [
    { action: "invite" }, { action: "join", code: "old" }, { action: "register" },
    { ...order, product: "Yoga" }, { ...order, id: "other" },
  ]) assert.throws(() => coaching(member, invalid), PlanError);
  assert.throws(() => coaching(trainer, order), PlanError);
  const a = coaching(member, order).assignments[0];
  assert.equal(coaching(member, order).assignments[0].expires, a.expires);
  const renewed = coaching(member, { ...order, pass: "order2" });
  assert.equal(renewed.assignments.length, 1);
  assert.equal(renewed.assignments[0].id, a.id);
  assert.equal(renewed.assignments[0].expires, a.expires + 90 * day);
});

test("only the assigned member sees and can activate their proposal", () => {
  process.env.WORKOUT_DB_DIR = mkdtempSync(join(tmpdir(), "gym-pt-test-"));
  const other = { ...member, id: "4" };
  const order = { action: "purchasePT", memberId: member.id, product: "PT 1:1", pass: "order1", id: trainer.id };
  const assignment = coaching(member, order).assignments[0].id;
  assert.throws(() => coaching(other, order), PlanError);
  coaching(other, { ...order, memberId: other.id });
  assert.equal(coaching(trainer).assignments.length, 2);
  const {id, version} = coaching(trainer, { action: "submit", assignment, plan: fixture() }).plans[0];
  assert.equal(coaching(other).plans.length, 0);
  assert.throws(() => coaching(other, {action: "accept", id, version}), PlanError);
  assert.equal(coaching(member).plans[0].decision, "pending");
  const accepted = coaching(member, { action: "accept", id, version }).plans[0];
  assert.equal(accepted.approved?.goal.memberId, member.id);
  assert.equal(accepted.approved?.goal.ptContractId, assignment);
});

test("verified service activation binds a trainer without exposing production checkout", () => {
  process.env.WORKOUT_DB_DIR = mkdtempSync(join(tmpdir(), "gym-pt-test-"));
  const env = process.env;
  const previous = env["NODE_ENV"];
  try {
    Object.assign(env, { NODE_ENV: "production" });
    const service = { pass: "verified", product: "PT 1:1", trainerId: trainer.id };
    assert.throws(() => coaching(member, {
      ...service, memberId: member.id, action: "purchasePT", id: trainer.id, verifiedPurchase: true,
    }), PlanError);
    const result = activatePTService(member, service);
    assert.equal(result.assignments[0].trainer, trainer.id);
    assert.equal(result.plans.length, 0);
  } finally {
    if (previous === undefined) Reflect.deleteProperty(env, "NODE_ENV");
    else Object.assign(env, { NODE_ENV: previous });
  }
});
