import { day } from "../classes/schedule";
import type { CoachingPlan } from "./coaching";
import { activePhases, type Goal, type Journal, type Phase } from "./model";

export type GoalStatus =
  | "paused"
  | "draft"
  | "scheduled"
  | "pending"
  | "changes"
  | "rejected"
  | "completed"
  | "archived";
export type GoalSource = "personal" | "trainer";
export type GoalItem = {
  key: string;
  status: GoalStatus;
  goal: Goal;
  items: Phase[];
  index?: number;
  closed?: number;
  record?: CoachingPlan;
};

export function goalList(j: Journal, plans: CoachingPlan[], today: number) {
  const others: GoalItem[] = [];
  const current = j.goal && j.goal.start <= today ? j.goal : undefined;
  if (j.goal && !current && j.goal.source !== "TRAINER") {
    others.push({ key: "scheduled", status: "scheduled", goal: j.goal, items: activePhases(j) });
  }
  if (j.paused) others.push({ key: "paused", status: "paused", goal: j.paused.goal, items: j.paused.phases });
  for (const record of plans) {
    if (record.closed) continue;
    const plan = record.proposal ?? record.approved;
    if (!plan || current?.id === record.id) continue;
    const status = record.proposal
      ? record.decision === "changes" || record.decision === "rejected"
        ? record.decision
        : "pending"
      : "scheduled";
    others.push({ key: record.id, status, goal: plan.goal, items: plan.phases, record });
  }
  if (j.builder)
    others.push({ key: "draft", status: "draft", goal: j.builder.goal, items: j.builder.phases });
  else if (j.goalDraft)
    others.push({
      key: "draft",
      status: "draft",
      goal: j.goalDraft,
      items: [...(j.pending ?? []), ...(j.draft ? [j.draft] : [])],
    });
  j.history
    ?.map((h, index) => ({ h, index }))
    .reverse()
    .forEach(({ h, index }) => {
      if (j.paused && h.goal.id === j.paused.goal.id && h.goal.source !== "TRAINER" && h.closed === j.paused.since - day) return;
      const record = plans.find((r) => r.id === h.goal.id);
      others.push({
        key: "history-" + index,
        goal: h.goal,
        index,
        closed: h.closed,
        status: h.review || (record?.closed && !record.retired) ? "completed" : "archived",
        items: j.phases.filter((p) => h.starts.includes(p.start)),
      });
    });
  return { current, others };
}

export function filterGoals(items: GoalItem[], statuses: GoalStatus[], source: GoalSource | "all") {
  return items.filter(
    (item) =>
      (!statuses.length || statuses.includes(item.status)) &&
      (source === "all" ||
        (source === "trainer") === !!(item.goal.trainerId || item.goal.source === "TRAINER" || item.record)),
  );
}
