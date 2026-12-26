import { day } from "../classes/schedule";
import { type Goal, type Phase, type Journal, activePhases } from "./model";
import type { Builder } from "./planning";

export type Plan = { goal: Goal; phases: Phase[] };
export type Assignment = {
  id: string;
  trainer: string;
  member: string;
  trainerName: string;
  memberName: string;
  expires: number;
};
export type Actuals = Pick<Journal, "logs" | "meals" | "habits" | "body" | "links">;
export type CoachingPlan = {
  id: string;
  assignment: string;
  version: number;
  proposal?: Plan;
  approved?: Plan;
  draft?: Builder;
  decision?: "pending" | "accepted" | "changes" | "rejected";
  messages: { author: string; text: string; time: number }[];
  reviews: NonNullable<Journal["reviews"]>;
  retired?: boolean;
  closed?: number;
  actuals?: Actuals;
};
export type CoachingData = {
  templates?: { id: string; plan: Plan }[];
  assignments: Assignment[];
  plans: CoachingPlan[];
  demoCheckout?: boolean;
  trainers?: { id: string; name: string }[];
};
export type Command = {
  action: string;
  id?: string;
  assignment?: string;
  version?: number;
  pass?: string;
  product?: string;
  memberId?: string;
  text?: string;
  phase?: number;
  plan?: Plan;
  draft?: Builder;
  actuals?: Actuals;
};
export const emptyJournal = (): Journal => ({ logs: {}, phases: [], body: {} });
export const overlaps = (a: Goal, b: Goal) => a.start <= b.end && b.start <= a.end;
export function phaseLocked(phase: Phase, today: number) {
  return phase.start <= today;
}
export function identify(plan: Plan, id: string, newId: () => string): Plan {
  const seen = new Set<string>();
  return {
    goal: { ...plan.goal, id },
    phases: plan.phases.map((p) => {
      const phaseId = p.id && !seen.has(p.id) ? p.id : newId();
      seen.add(phaseId);
      return { ...p, id: phaseId, goalId: id };
    }),
  };
}

// Plan data is owned by the coaching service. Only the member's observations
// and explicit links are persisted in the personal journal.
export function withCoaching(raw: Journal, plans: CoachingPlan[], today: number) {
  const records = plans
    .filter((r) => r.approved)
    .sort((a, b) => a.approved!.goal.start - b.approved!.goal.start);
  if (!records.length) return raw;
  const takeover = records.find(
    (r) =>
      raw.goal &&
      r.approved!.goal.start <= today &&
      r.approved!.goal.start <= (r.closed ?? Infinity) &&
      raw.goal.start <= (r.closed ?? Infinity) &&
      overlaps(raw.goal, r.approved!.goal),
  );
  const pausedAt = takeover?.approved?.goal.start;
  const active =
    records.find((r) => !r.closed && r.approved!.goal.start <= today && r.approved!.goal.end >= today) ??
    (!raw.goal || pausedAt
      ? records.filter((r) => !r.closed && r.approved!.goal.start <= today).at(-1)
      : undefined);
  const personal = activePhases(raw);
  const j: Journal = {
    ...raw,
    goal: active?.approved?.goal ?? (pausedAt ? undefined : raw.goal),
    phases: [...raw.phases],
    history: [...(raw.history ?? [])],
    reviews: { ...raw.reviews },
  };
  if (pausedAt && raw.goal) {
    const remaining = personal
      .filter((p) => p.end >= pausedAt)
      .map((p) => {
        const skip = Math.max(0, (pausedAt - p.start) / day);
        const rotate = <T>(items: T[]) => items.map((_, i) => items[(i + skip) % 7]);
        const targets = p.targets;
        return {
          ...p,
          start: Math.max(p.start, pausedAt),
          week: rotate(p.week),
          splits: p.splits && rotate(p.splits),
          targets: targets && {
            ...targets,
            burn: rotate(targets.burn),
            duration: rotate(targets.duration),
            aerobic: rotate(targets.aerobic),
            autoTime: targets.autoTime && rotate(targets.autoTime),
            autoBurn: targets.autoBurn && rotate(targets.autoBurn),
            schedule:
              targets.schedule &&
              Object.fromEntries(
                Object.entries(targets.schedule).map(([key, indices]) => [
                  key,
                  indices.map((i) => (i - (skip % 7) + 7) % 7),
                ]),
              ),
          },
        };
      });
    j.paused = {
      goal: { ...raw.goal, start: Math.max(raw.goal.start, pausedAt) },
      phases: remaining,
      since: pausedAt,
    };
    j.phases = raw.phases.flatMap((p) =>
      !personal.includes(p)
        ? [p]
        : p.start >= pausedAt
          ? []
          : [{ ...p, end: Math.min(p.end, pausedAt - day) }],
    );
    if (raw.goal.start < pausedAt)
      j.history!.push({
        goal: raw.goal,
        closed: pausedAt - day,
        starts: personal.filter((p) => p.start < pausedAt).map((p) => p.start),
      });
  } else if (raw.goal && active && raw.goal.end < active.approved!.goal.start)
    j.history!.push({ goal: raw.goal, closed: raw.goal.end, starts: personal.map((p) => p.start) });
  for (const r of records) {
    const plan = r.approved!;
    if (!r.closed && plan.goal.start > today) continue;
    const phases = r.retired
      ? plan.phases
          .filter((p) => p.start <= r.closed!)
          .map((p) => ({ ...p, end: Math.min(p.end, r.closed!) }))
      : plan.phases;
    j.phases.push(...phases);
    Object.assign(j.reviews!, r.reviews);
    if (r.closed) j.history!.push({ goal: plan.goal, closed: r.closed, starts: phases.map((p) => p.start) });
  }
  j.phases.sort((a, b) => a.start - b.start);
  return j;
}
export function copyPlan(plan: Plan, start: number): Builder {
  const { goal, phases } = plan;
  const shift = start - goal.start;
  return {
    editing: false,
    mode: "count",
    amount: phases.length,
    index: 0,
    weekday: 0,
    step: 0,
    goal: { name: goal.name, description: goal.description, baseline: goal.baseline, target: goal.target, start, end: goal.end + shift },
    phases: phases.map((p) => ({
      ...p,
      id: undefined,
      goalId: undefined,
      startedAt: undefined,
      revisions: undefined,
      start: p.start + shift,
      end: p.end + shift,
    })),
  };
}
export function personalOnly(next: Journal, raw: Journal, plans: CoachingPlan[]): Journal {
  const ids = new Set(plans.flatMap((r) => (r.approved ? [r.id] : [])));
  if (!ids.size) return next;
  const owned = next.goal?.source === "TRAINER";
  if (next.paused && !raw.paused && (owned || !next.goal)) {
    return {
      ...next,
      goal: raw.goal,
      phases: raw.phases,
      history: raw.history,
      reviews: raw.reviews,
      paused: undefined,
    };
  }
  const reviews = { ...next.reviews };
  for (const record of plans)
    for (const phase of record.approved?.phases ?? []) {
      if (phase.start <= (record.closed ?? Infinity)) delete reviews[phase.start];
    }
  return {
    ...next,
    goal: owned ? raw.goal : next.goal,
    reviews,
    phases: next.phases.filter((p) => !p.goalId || !ids.has(p.goalId)),
    history: owned ? raw.history : next.history?.filter((h) => h.goal.source !== "TRAINER"),
  };
}
export function observations(j: Actuals, plan: Plan, today: number): Actuals {
  const result: Actuals = { logs: {}, body: {}, habits: {}, meals: {}, links: {} };
  for (const [key, link] of Object.entries(j.links ?? {})) {
    const date = Number(key);
    if (
      date > today ||
      link.goalId !== plan.goal.id ||
      !plan.phases.some((p) => p.id === link.phaseId && p.start <= date && date <= p.end)
    )
      continue;
    result.links![date] = link;
    if (j.logs[date]) result.logs[date] = j.logs[date];
    if (j.meals?.[date]) result.meals![date] = j.meals[date];
    if (j.habits?.[date]) result.habits![date] = j.habits[date];
    if (j.body[date]) result.body[date] = j.body[date];
  }
  return result;
}
