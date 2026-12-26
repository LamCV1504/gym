import { test } from "node:test";
import assert from "node:assert/strict";
import { goalList, filterGoals } from "./goal-list";
import { emptyJournal, type CoachingPlan } from "./coaching";
import { day } from "../classes/schedule";
import { parse } from "./model";

const today = parse("2026-12-25");
const body = { weight: 70, muscle: 30, fat: 25 };
const goal = { name: "Goal", start: today, end: today + day, baseline: body, target: body, id: "self" };
const pt = { ...goal, id: "pt", trainerId: "trainer", source: "TRAINER" as const };
const pending: CoachingPlan = {
  id: "pt",
  assignment: "a",
  version: 1,
  reviews: {},
  messages: [],
  proposal: { goal: pt, phases: [] },
  decision: "pending",
};

test("empty and scheduled goals leave the current section empty", () => {
  assert.deepEqual(goalList(emptyJournal(), [], today), { current: undefined, others: [] });
  const j = { ...emptyJournal(), goal: { ...goal, start: today + day } };
  const list = goalList(j, [], today);
  assert.equal(list.current, undefined);
  assert.equal(list.others[0].status, "scheduled");
  assert.equal(goalList(j, [], today + day).others.length, 0);
});
test("only inactive goals match combined status and trainer filters", () => {
  const j = {
    ...emptyJournal(),
    goal,
    goalDraft: goal,
    history: [{ goal: pt, starts: [], closed: today - day }],
  };
  const { current, others } = goalList(j, [{ ...pending, id: "second" }], today);
  assert.equal(current, goal);
  assert.equal(others.length, 3);
  assert.equal(filterGoals(others, ["pending", "archived"], "trainer").length, 2);
  assert.equal(filterGoals(others, ["draft"], "trainer").length, 0);
  assert.equal(filterGoals(others, [], "personal").length, 1);
});
test("an active trainer goal stays out of other goals", () => {
  const j = { ...emptyJournal(), goal: pt };
  const list = goalList(
    j,
    [{ ...pending, proposal: undefined, approved: pending.proposal, decision: "accepted" }],
    today,
  );
  assert.equal(list.current, pt);
  assert.deepEqual(list.others, []);
});
