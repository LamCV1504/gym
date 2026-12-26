import { services } from "../modules/member/membership/catalog";
import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import { memberDb } from "./member-db.mjs";
import { day, midnight } from "../modules/member/classes/schedule";
import {
  copyPlan,
  identify,
  observations,
  overlaps,
  phaseLocked,
  type Plan,
  type Assignment,
  type CoachingPlan,
  type CoachingData,
} from "../modules/member/workout/coaching";
import { progress, validMetrics } from "../modules/member/workout/planning";
import type { User } from "../stores/auth-store";

const n = z.number().nonnegative(),
  date = n
    .int()
    .max(8640000000000000)
    .refine((v) => midnight(v) === v);
const text = z.string().trim().max(500);
const body = z.object({ weight: n, fat: n.max(100), muscle: n, waist: n.optional() });
const range = { start: date, end: date };
const macro = z.object({ protein: n, carbs: n, fat: n });
const row = z.object({
  name: text.min(1),
  reps: n,
  kg: n,
  rest: n.optional(),
  done: z.boolean(),
  secondsPerRep: n.optional(),
  skipped: z.boolean().optional(),
  plannedExerciseId: text.nullish(),
});
const numbers = z.record(text, n);
const targets = z.object({
  training: macro,
  rest: macro,
  habits: numbers,
  schedule: z.record(text, z.array(n.int().max(6))).optional(),
  duration: z.array(n).length(7),
  aerobic: z.array(n).length(7),
  burn: z.array(n).length(7),
  increase: n,
  autoTime: z.array(z.boolean()).length(7).optional(),
  autoBurn: z.array(z.boolean()).length(7).optional(),
});
const phase = body.extend({
  ...range,
  id: text.optional(),
  goal: text,
  frequency: n,
  adherence: n,
  cardio: n,
  exercise: text,
  record: n,
  week: z.array(z.array(row)).length(7),
  targets,
  splits: z
    .array(z.enum(["auto", "push", "pull", "legs", "upper", "lower", "full", "core", "cardio", "rest"]))
    .length(7)
    .optional(),
  manual: z.array(z.enum(["weight", "muscle", "fat", "waist"])).optional(),
});
const payload = z.object({
  goal: z.object({ ...range, name: text, description: z.string().max(1000).optional(), baseline: body, target: body }),
  phases: z.array(phase).min(1),
});
const draft = payload.extend({
  index: n.int(),
  step: n.int().max(2),
  weekday: n.int().max(6),
  mode: z.enum(["count", "duration"]),
  amount: n.int().positive(),
  editing: z.boolean(),
  originalStart: date.optional(),
});
const records = <T extends z.ZodType>(schema: T) => z.record(z.string().regex(/^\d+$/), schema);
const actuals = z.object({
  links: records(z.object({ goalId: text.nullable(), phaseId: text.nullable() })),
  logs: records(
    z.object({
      rows: z.array(row),
      minutes: n,
      cardio: n,
      finished: z.boolean(),
      burned: n.optional(),
      estimatedBurn: z.boolean().optional(),
    }),
  ),
  meals: records(z.array(macro.extend({ name: text, slot: text }))).default({}),
  habits: records(numbers).default({}),
  body: records(body),
});
const command = z.object({
  action: text,
  id: text.optional(),
  assignment: text.optional(),
  version: n.optional(),
  text: text.optional(),
  pass: text.optional(),
  product: text.optional(),
  memberId: text.optional(),
  phase: date.optional(),
  plan: payload.optional(),
  draft: draft.optional(),
  actuals: actuals.optional(),
});
export class PlanError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
function check(value: unknown, status = 403, msg = "Không có quyền thực hiện thao tác này."): asserts value {
  if (!value) throw new PlanError(status, msg);
}
function validate(plan: Plan, existing: Plan | undefined, today: number) {
  const { goal, phases } = plan;
  check(
    goal.name && validMetrics(goal.baseline, goal.target) && goal.end >= today,
    400,
    "Kiểm tra mục tiêu và ngày kết thúc.",
  );
  for (const [i, p] of phases.entries()) {
    check(
      p.goal &&
        p.start >= goal.start &&
        p.end <= goal.end &&
        p.end >= p.start &&
        p.end - p.start < 366 * day &&
        (!i || phases[i - 1].end < p.start) &&
        progress(p).every(Boolean) &&
        p.week.flat().every((r) => !r.done && !r.skipped && r.reps > 0),
      400,
      "Kiểm tra ngày, bài tập, dinh dưỡng và thói quen của từng Phase.",
    );
  }
  if (existing) {
    const locked = existing.phases.filter((p) => phaseLocked(p, today));
    check(
      isDeepStrictEqual(
        locked,
        phases.filter((p) => phaseLocked(p, today)),
      ) &&
        (!locked.length || goal.start === existing.goal.start),
      409,
      "Phase đã bắt đầu. Giữ nguyên lịch cũ và chỉ chỉnh sửa Phase tương lai.",
    );
  }
}

// For a verified server-side membership event. This entry point is never populated from a request body.
export function activatePTService(member: User, service: { pass: string; product: string; trainerId: string }) {
  return transact(member, { action: "purchasePT", id: service.trainerId, pass: service.pass, product: service.product }, true);
}

export function coaching(user: User, input?: unknown): CoachingData {
  return transact(user, input, false);
}

function transact(user: User, input: unknown, verifiedPurchase: boolean): CoachingData {
  const trainer = user.role === "trainer";
  check(trainer || user.role === "member");
  const db = memberDb();
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS pt_templates(id TEXT PRIMARY KEY,trainer TEXT,data TEXT);
      CREATE TABLE IF NOT EXISTS pt_services(member TEXT, pass TEXT, assignment TEXT, PRIMARY KEY(member,pass));
      CREATE TABLE IF NOT EXISTS pt_assignments(id TEXT PRIMARY KEY,trainer TEXT,member TEXT,trainerName TEXT,memberName TEXT,expires INTEGER);
      CREATE TABLE IF NOT EXISTS pt_plans(id TEXT PRIMARY KEY,assignment TEXT REFERENCES pt_assignments(id),data TEXT);
    `);
    return db
      .transaction(() => {
        const now = Date.now(),
          today = midnight(now);
        const args = input === undefined ? undefined : command.safeParse(input);
        check(!args || args.success, 400, "Dữ liệu không hợp lệ.");
        const c = args?.data;
        const list = () =>
          db
            .prepare("SELECT * FROM pt_assignments WHERE trainer=? ORDER BY expires DESC")
            .all(user.id) as Assignment[];
        const assignments = () =>
          trainer
            ? list()
            : (db.prepare("SELECT * FROM pt_assignments WHERE member=?").all(user.id) as Assignment[]);
        const read = () =>
          assignments().flatMap((a) =>
            (db.prepare("SELECT data FROM pt_plans WHERE assignment=?").all(a.id) as { data: string }[]).map(
              (r) => JSON.parse(r.data) as CoachingPlan,
            ),
          );
        const trainers = trainer
          ? []
          : user.id.startsWith("member-")
            ? (process.env.TRAINER_ACCOUNT_IDS ?? "").split(",").flatMap((id) => {
                const row = db.prepare("SELECT id,name FROM members WHERE id=?").get(id.trim()) as
                  | { id: string; name: string }
                  | undefined;
                return row ? [row] : [];
              })
            : [{ id: "2", name: "Trainer User" }];
        if (c?.action === "purchasePT") {
          // Membership checkout is a simulator. Never accept a browser as proof of payment in production.
          check(!trainer && c.pass && (verifiedPurchase ||
            (process.env.NODE_ENV !== "production" && c.memberId === user.id)));
          const product = services.find((service) => service.name === c.product && service.name.startsWith("PT "));
          check(product, 400, "Gói PT không hợp lệ.");
          const active = assignments().find((a) => a.expires > now);
          const coach = trainers.find((t) => t.id === (active?.trainer ?? c.id));
          check(coach && coach.id !== user.id && coach.id === c.id, 409, "PT không còn khả dụng.");
          const receipt = db.prepare("SELECT assignment FROM pt_services WHERE member=? AND pass=?")
            .get(user.id, c.pass) as { assignment: string } | undefined;
          if (receipt) {
            check(receipt.assignment === active?.id, 409, "Gói này đã được sử dụng.");
          } else {
            const id = active?.id ?? randomUUID();
            const expires = (active?.expires ?? now) + product.days * day;
            if (active) {
              db.prepare("UPDATE pt_assignments SET expires=? WHERE id=?").run(expires, id);
            } else {
              db.prepare("INSERT INTO pt_assignments VALUES (?,?,?,?,?,?)").run(
                id, coach.id, user.id, coach.name, user.name, expires,
              );
            }
            db.prepare("INSERT INTO pt_services VALUES (?,?,?)").run(user.id, c.pass, id);
          }
        } else if (c?.action === "template") {
          check(trainer && c.text);
          const source = read().find((r) => r.id === c.id);
          const plan = source?.approved ?? source?.proposal;
          check(plan);
          const copy = copyPlan(plan, midnight(day));
          const zero = { weight: 0, fat: 0, muscle: 0 };
          const template: Plan = {
            goal: { ...copy.goal, description: undefined, name: c.text, baseline: zero, target: zero },
            phases: copy.phases.map((p, i) => ({
              ...p,
              ...zero,
              goal: "Phase " + (i + 1),
              waist: 0,
              manual: [],
              record: 0,
              week: p.week.map((rows) =>
                rows.map((row) => ({ ...row, kg: 0, plannedExerciseId: undefined })),
              ),
            })),
          };
          db.prepare("INSERT INTO pt_templates VALUES (?,?,?)").run(
            randomUUID(),
            user.id,
            JSON.stringify(template),
          );
        } else if (c?.action === "deleteTemplate") {
          check(trainer && c.id);
          db.prepare("DELETE FROM pt_templates WHERE id=? AND trainer=?").run(c.id, user.id);
        } else if (c) {
          const all = read();
          const previous = all.find((p) => p.id === c.id);
          const a = assignments().find((v) => v.id === (previous?.assignment ?? c.assignment));
          check(a && a.expires > now);
          check(previous || (!c.id && trainer && ["submit", "draft"].includes(c.action)));
          const r: CoachingPlan = previous ?? {
            id: randomUUID(),
            assignment: a.id,
            version: 0,
            reviews: {},
            messages: [],
          };
          check(!r.closed);
          if (c.action !== "share")
            check((c.version ?? 0) === r.version, 409, "Kế hoạch đã thay đổi. Vui lòng tải lại.");
          const note = () => {
            if (c.text) r.messages.push({ author: user.name, time: now, text: c.text });
          };
          switch (c.action) {
            case "draft":
              check(trainer && c.draft && c.draft.index < c.draft.phases.length);
              r.draft = c.draft;
              break;
            case "submit": {
              check(trainer && c.plan);
              const next = identify(c.plan, r.id, randomUUID);
              next.goal = {
                ...next.goal,
                memberId: a.member,
                source: "TRAINER",
                trainerId: a.trainer,
                ptContractId: a.id,
                trainerName: a.trainerName,
              };
              validate(next, r.approved, today);
              check(r.approved || next.goal.start >= today, 409, "Hãy cập nhật ngày bắt đầu.");
              check(next.goal.start < a.expires, 409, "Ngày bắt đầu nằm ngoài hợp đồng.");
              r.proposal = next;
              r.decision = "pending";
              delete r.draft;
              break;
            }
            case "accept": {
              check(!trainer && r.decision === "pending" && r.proposal);
              validate(r.proposal, r.approved, today);
              const goal = r.proposal.goal;
              check(goal.start < a.expires, 409, "Ngày bắt đầu nằm ngoài hợp đồng.");
              if (!r.approved) check(goal.start >= today, 409, "Hãy yêu cầu PT cập nhật ngày bắt đầu.");
              check(
                !all.some(
                  (x) =>
                    x.id !== r.id &&
                    x.approved &&
                    overlaps(goal, {
                      ...x.approved.goal,
                      end: Math.min(
                        x.approved.goal.end,
                        x.closed ?? Infinity,
                        midnight(assignments().find((a) => a.id === x.assignment)!.expires - 1),
                      ),
                    }),
                ),
                409,
                "Trùng thời gian với kế hoạch đã duyệt.",
              );
              r.approved = r.proposal;
              r.approved.goal.approvedAt = now;
              r.decision = "accepted";
              delete r.proposal;
              break;
            }
            case "reject":
            case "changes":
              check(!trainer && r.decision === "pending" && r.proposal);
              check(c.action === "reject" || c.text, 400, "Nhập nội dung cần điều chỉnh.");
              r.decision = c.action === "reject" ? "rejected" : "changes";
              note();
              break;
            case "feedback":
              check(r.approved && c.text);
              note();
              break;
            case "share": {
              check(!trainer && c.actuals && r.approved);
              const incoming = observations(c.actuals, r.approved, today);
              if (r.actuals) {
                for (const [key, link] of Object.entries(r.actuals.links ?? {})) {
                  const d = Number(key);
                  if (incoming.links![d]) continue;
                  incoming.links![d] = link;
                  for (const field of ["logs", "body", "meals", "habits"] as const) {
                    if (r.actuals[field]?.[d])
                      Object.assign(incoming[field]!, { [d]: r.actuals[field]![d] });
                  }
                }
              }
              r.actuals = incoming;
              break;
            }
            case "review":
              check(
                trainer && r.approved?.phases.some((p) => p.start === c.phase && p.end <= today) && c.phase,
              );
              r.reviews[c.phase] = { date: today, note: c.text ?? "" };
              break;
            case "complete":
              check(
                trainer &&
                  r.approved &&
                  r.approved.phases.every((p) => r.reviews[p.start]) &&
                  r.decision !== "pending",
              );
              r.closed = today;
              note();
              break;
            default:
              throw new PlanError(400, "Thao tác không hợp lệ.");
          }
          if (c.action !== "share") r.version++;
          db.prepare(
            "INSERT INTO pt_plans VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data",
          ).run(r.id, a.id, JSON.stringify(r));
        }
        const links = assignments();
        // Materialize the immutable cutoff on the first read after expiry.
        for (const r of read()) {
          const contract = links.find((a) => a.id === r.assignment)!;
          if (contract.expires > now || r.closed) continue;
          r.closed = midnight(contract.expires - 1);
          r.retired = true;
          r.version++;
          db.prepare("UPDATE pt_plans SET data=? WHERE id=?").run(JSON.stringify(r), r.id);
        }
        const plans = read()
          .filter((p) => trainer || p.approved || (!p.closed && p.proposal))
          .map((p) => {
            if (p.approved) p.approved.goal.ptContractId = p.assignment;
            if (!trainer) {
              delete p.draft;
              delete p.actuals;
              if (!links.some((a) => a.id === p.assignment && a.expires > now)) delete p.proposal;
            }
            return p;
          });
        const templates = trainer
          ? (
              db.prepare("SELECT id,data FROM pt_templates WHERE trainer=?").all(user.id) as {
                id: string;
                data: string;
              }[]
            ).map((row) => ({ id: row.id, plan: JSON.parse(row.data) as Plan }))
          : undefined;
        return { assignments: links, plans, trainers, templates, demoCheckout: process.env.NODE_ENV !== "production" };
      })
      .immediate();
  } finally {
    db.close();
  }
}
