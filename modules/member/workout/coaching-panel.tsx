"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-time-picker";
import { useConfirmation } from "@/components/ui/form-feedback";
import { useClasses } from "../classes/hooks/use-classes";
import { day, format, midnight } from "../classes/schedule";
import { type CoachingPlan, type Plan, copyPlan, emptyJournal, observations, overlaps } from "./coaching";
import { coachingRequest, type Coaching, useCoaching } from "./use-coaching";
import { type Journal, iso, parse, sets, days } from "./model";
import { Planner } from "./planner";
import { type Builder, metrics } from "./planning";
import { PlanSummary } from "./phase-panels";
import { splitLabels, suggestions } from "./workout-splits";
import { adherenceStats } from "./journal-panels";
import { trainingProgress } from "./tracking";

const actions = "flex flex-wrap justify-end gap-2";
const box = "space-y-3 rounded-xl border p-4";
const labels = {
  pending: "Chờ hội viên xác nhận",
  accepted: "Đã duyệt",
  changes: "Yêu cầu điều chỉnh",
  rejected: "Đã từ chối",
};
const all = [...new Set(Object.values(suggestions).flat())];

function PlanDetails({ plan }: { plan: Plan }) {
  const { locale } = useClasses();
  const { goal, phases } = plan;
  const names = { weight: "Cân nặng (kg)", fat: "Mỡ (%)", muscle: "Cơ (kg)", waist: "Eo (cm)" };
  return (
    <details className={box}>
      <summary className="cursor-pointer font-medium">
        {goal.name} · {iso(goal.start)} → {iso(goal.end)} · {phases.length} Phase
      </summary>
      {metrics.map((k) =>
        goal.target[k] ? (
          <p key={k}>
            {names[k]} · {goal.baseline[k]} → {goal.target[k]}
          </p>
        ) : null,
      )}
      {phases.map((p) => (
        <details key={p.start} className={box}>
          <summary className="cursor-pointer">
            {p.goal} · {iso(p.start)} → {iso(p.end)}
          </summary>
          <p>
            {metrics
              .filter((k) => p[k])
              .map((k) => names[k] + " " + p[k])
              .join(" · ")}
          </p>
          <p>
            {p.frequency} buổi/tuần · {p.cardio} phút cardio · {p.adherence}% tuân thủ · +
            {p.targets?.increase} kg/tuần {p.exercise && " · PR " + p.exercise + " " + p.record + "kg"}
          </p>
          {p.week.slice(0, 1 + (p.end - p.start) / day).map((rows, i) => (
            <div key={i} className="border-t pt-2">
              <strong>
                {format(p.start + i * day, locale, { weekday: "long" })} ·{" "}
                {splitLabels[p.splits?.[i] ?? "auto"] || "Tự chọn"}
              </strong>
              <p>
                {p.targets?.duration[i]} phút · Cardio {p.targets?.aerobic[i]} phút · {p.targets?.burn[i]}{" "}
                kcal
              </p>
              {rows.map((row, k) => (
                <p key={k}>
                  {row.name} · {row.kg} kg × {row.reps} · nghỉ {row.rest ?? 0}s
                </p>
              ))}
            </div>
          ))}
          <PlanSummary phase={p} />
          {Object.entries(p.targets?.schedule ?? {}).map(([key, idx]) => (
            <p key={key}>
              {key} · {idx.map((i) => format(p.start + i * day, locale, { weekday: "short" })).join(", ")}
            </p>
          ))}
        </details>
      ))}
    </details>
  );
}

function Messages({
  record: r,
  api,
  trainer = false,
  enabled = true,
}: {
  record: CoachingPlan;
  api: Coaching;
  trainer?: boolean;
  enabled?: boolean;
}) {
  const [text, write] = useState("");
  const pending = r.proposal && r.decision === "pending" && !trainer;
  async function send(action: string) {
    if (await api.run({ action, text, id: r.id, version: r.version })) write("");
  }
  return (
    <>
      {r.messages.map((m, i) => (
        <p key={i} className="break-words rounded-xl bg-muted p-3">
          <strong>{m.author}</strong> · {m.text}
        </p>
      ))}
      {enabled && !r.closed && (pending || r.approved) && (
        <>
          <Input
            placeholder={trainer ? "Nhận xét cho hội viên" : "Gửi phản hồi cho PT"}
            value={text}
            maxLength={500}
            onChange={(e) => write(e.target.value)}
          />
          <div className={actions}>
            {pending && (
              <Button disabled={api.pending} variant="ghost" onClick={() => send("reject")}>
                Từ chối
              </Button>
            )}
            <Button
              variant="outline"
              disabled={api.pending || !text.trim()}
              onClick={() => send(pending ? "changes" : "feedback")}
            >
              {pending ? "Yêu cầu điều chỉnh" : trainer ? "Gửi nhận xét" : "Gửi phản hồi"}
            </Button>
          </div>
        </>
      )}
    </>
  );
}

export function MemberCoaching({
  api,
  j,
  today,
  copy,
}: {
  copy: (plan: Plan) => void;
  api: Coaching;
  j: Journal;
  today: number;
}) {
  const [code, setCode] = useState("");
  const ask = useConfirmation();
  const { now, tr } = useClasses();
  const active = api.data?.assignments.find((a) => a.expires > now);
  const plans = api.data?.plans ?? [];
  const count = plans.filter((r) => r.decision === "pending" && r.proposal).length;
  return (
    <Card className="p-4">
      <CardTitle>{tr("Kế hoạch từ PT","Trainer plans","PTプラン")} {count > 0 && <Badge>{count} {tr("chờ xác nhận","pending","確認待ち")}</Badge>}</CardTitle>
      {api.error && <p role="alert">{api.error}</p>}
      {active ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            {active.trainerName} · đến {iso(active.expires - 1)}
          </span>
          <Button
            variant="outline"
            disabled={api.pending}
            onClick={async () => {
              if (await ask("Ngắt kết nối? PT sẽ mất quyền xem nhật ký. Kế hoạch đã duyệt vẫn được giữ."))
                await api.run({ action: "disconnect", assignment: active.id });
            }}
          >
            Ngắt kết nối
          </Button>
        </div>
      ) : (
        <div className="max-w-lg">
          <label htmlFor="trainer-invite">{tr("Kết nối với huấn luyện viên","Connect with a trainer","トレーナーと連携")}</label>
          <div className="mt-3 flex flex-wrap gap-2">
            <Input
              id="trainer-invite"
              className="min-w-40 flex-1"
              value={code}
              placeholder={tr("Mã mời của PT","Trainer invite code","招待コード")}
              onChange={(e) => setCode(e.target.value.trim())}
            />
            <Button
              disabled={!code || api.pending}
              onClick={async () => {
                if (await api.run({ action: "join", code })) setCode("");
              }}
            >
              {tr("Kết nối","Connect","連携")}
            </Button>
          </div>
        </div>
      )}
      {plans.map((r) => {
        const connected = active?.id === r.assignment;
        const proposal = r.proposal;
        const conflict =
          proposal &&
          [
            j.goal,
            ...(j.history ?? []).map((h) => ({ ...h.goal, end: Math.min(h.goal.end, h.closed) })),
          ].find((g) => g && g.id !== r.id && overlaps(proposal.goal, g));
        return (
          <div key={r.id} className={box}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>{(proposal ?? r.approved)?.goal.trainerName} · Chỉ xem</strong>
              <Badge>
                {r.retired
                  ? "Đã dừng"
                  : r.closed
                    ? "Đã hoàn thành"
                    : !connected
                      ? "Đã ngắt kết nối"
                      : r.decision
                        ? labels[r.decision]
                        : ""}
              </Badge>
            </div>
            {r.approved && <PlanDetails plan={r.approved} />}
            {proposal && (
              <>
                <CardDescription>{r.approved ? "Bản điều chỉnh" : "Kế hoạch đề xuất"}</CardDescription>
                <PlanDetails plan={proposal} />
              </>
            )}
            {r.approved && !connected && !r.closed && (
              <div className={actions}>
                <Button
                  variant="outline"
                  disabled={api.pending}
                  onClick={async () => {
                    if (await ask("Dừng áp dụng lịch của PT sau hôm nay? Nhật ký đã ghi vẫn được giữ."))
                      await api.run({ action: "retire", id: r.id, version: r.version });
                  }}
                >
                  Dừng áp dụng
                </Button>
              </div>
            )}
            {r.approved && r.closed && j.goal?.source !== "TRAINER" && (
              <div className={actions}>
                <Button variant="outline" onClick={() => copy(r.approved!)}>
                  Sao chép thành kế hoạch cá nhân
                </Button>
              </div>
            )}
            <Messages api={api} record={r} enabled={connected} />
            {proposal && connected && r.decision === "pending" && (
              <>
                {proposal.goal.end < today && (
                  <p role="alert">Đề xuất đã hết hạn. Hãy yêu cầu PT cập nhật ngày.</p>
                )}
                <CardDescription>
                  Khi áp dụng, PT được xem các buổi tập, bữa ăn, thói quen và số đo bạn ghi cho kế hoạch này
                  trong thời gian kết nối. Ảnh không được chia sẻ.
                </CardDescription>
                {conflict && (
                  <p role="alert">
                    Trùng thời gian với {conflict.name}. Hãy yêu cầu PT điều chỉnh hoặc giữ kế hoạch hiện tại.
                  </p>
                )}
                <div className={actions}>
                  <Button
                    disabled={!!conflict || proposal.goal.end < today || api.pending}
                    onClick={async () => {
                      if (await ask("Xác nhận áp dụng kế hoạch và chia sẻ nhật ký của các Phase này với PT?"))
                        await api.run({ action: "accept", id: r.id, version: r.version });
                    }}
                  >
                    Xác nhận & áp dụng
                  </Button>
                </div>
              </>
            )}
          </div>
        );
      })}
    </Card>
  );
}

export function ShareJournal({ j, record, today }: { j: Journal; record: CoachingPlan; today: number }) {
  const [error, fail] = useState(false);
  const content = JSON.stringify(observations(j, record.approved!, today));
  useEffect(() => {
    if (!Object.keys(JSON.parse(content).links).length) return;
    const timer = setTimeout(() => {
      coachingRequest({
        action: "share",
        id: record.id,
        version: record.version,
        actuals: JSON.parse(content),
      })
        .then(() => fail(false))
        .catch(() => fail(true));
    }, 350);
    return () => clearTimeout(timer);
  }, [content, record.id, record.version]);
  return error ? <p role="alert">Chưa đồng bộ được nhật ký với PT.</p> : null;
}

function TrainerJournal({ record: r, api, today }: { record: CoachingPlan; api: Coaching; today: number }) {
  const plan = r.approved!;
  const j: Journal = {
    ...emptyJournal(),
    ...r.actuals,
    goal: plan.goal,
    phases: plan.phases,
    reviews: r.reviews,
  };
  const [note, setNote] = useState("");
  const ask = useConfirmation();
  const send = async (action: string, phase?: number) => {
    if (await ask(action === "review" ? "Xác nhận hoàn thành Phase này?" : "Xác nhận hoàn thành mục tiêu?")) {
      if (await api.run({ action, id: r.id, version: r.version, phase, text: note })) setNote("");
    }
  };
  return (
    <details className={box}>
      <summary className="cursor-pointer">Daily Journal · Tổng kết</summary>
      {plan.phases.map((p) => {
        const dates = days(p.start, Math.min(p.end, today));
        const { adherence } = adherenceStats(j, dates);
        return (
          <div className={box} key={p.start}>
            <strong>
              {p.goal} · Tuân thủ {adherence == null ? "—" : Math.round(adherence * 100) + "%"}
            </strong>
            {dates
              .filter((d) => j.links?.[d])
              .reverse()
              .map((d) => {
                const log = j.logs[d],
                  body = j.body[d],
                  score = trainingProgress(j, d);
                return (
                  <details key={d}>
                    <summary className="cursor-pointer">
                      {iso(d)} · {score.performed}/{score.planned} bài · {sets(log).length} sets ·{" "}
                      {log?.minutes ?? 0} phút · {log?.burned ?? 0} kcal
                    </summary>
                    {log?.rows.map((row, i) => (
                      <p key={i}>
                        {row.skipped ? "Bỏ qua" : row.done ? "✓" : "—"} {row.name} · {row.kg} kg × {row.reps}
                      </p>
                    ))}
                    {j.meals?.[d]?.map((m, i) => (
                      <p key={i}>
                        {m.slot} · {m.name} · P {m.protein} · C {m.carbs} · F {m.fat}
                      </p>
                    ))}
                    {Object.entries(j.habits?.[d] ?? {}).map(([k, v]) => (
                      <p key={k}>
                        {k} · {v}
                      </p>
                    ))}
                    {body && (
                      <p>
                        {body.weight} kg · SMM {body.muscle} kg · BF {body.fat}%
                      </p>
                    )}
                  </details>
                );
              })}
            {r.reviews[p.start] ? (
              <p>Đã tổng kết · {r.reviews[p.start].note}</p>
            ) : (
              today >= p.end && (
                <div className={actions}>
                  <Input
                    placeholder="Ghi chú tổng kết"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    maxLength={500}
                  />
                  <Button disabled={api.pending} onClick={() => send("review", p.start)}>
                    Hoàn thành Phase
                  </Button>
                </div>
              )
            )}
          </div>
        );
      })}
      {!r.closed && r.decision !== "pending" && plan.phases.every((p) => r.reviews[p.start]) && (
        <div className={actions}>
          <Button disabled={api.pending} onClick={() => send("complete")}>
            Hoàn thành mục tiêu
          </Button>
        </div>
      )}
    </details>
  );
}

export function TrainerPlans() {
  const api = useCoaching();
  const { now } = useClasses();
  const today = midnight(now);
  const ask = useConfirmation();
  const [expiry, setExpiry] = useState("");
  const [invite, setInvite] = useState("");
  const [selected, select] = useState("");
  const [editor, open] = useState<{ assignment: string; id?: string; draft?: Builder; version: number }>();
  const assignments = api.data?.assignments.filter((a) => a.expires > now) ?? [];
  const member = assignments.find((a) => a.id === selected) ?? assignments[0];
  const plans = api.data?.plans.filter((p) => p.assignment === member?.id) ?? [];
  const record = plans.find((p) => p.id === editor?.id);
  if (!today || api.loading) return null;
  if (editor && member && editor.assignment === member.id && (!editor.id || record)) {
    const plan = record?.approved;
    const j: Journal = { ...emptyJournal(), ...plan, builder: editor.draft };
    async function submit(data: { plan: Plan } | { draft: Builder }) {
      const res = await api.run({
        ...data,
        action: "draft" in data ? "draft" : "submit",
        assignment: member.id,
        id: editor?.id,
        version: editor?.version,
      });
      if (!res) return false;
      if ("draft" in data) {
        const saved = res.plans.find((p) =>
          editor?.id
            ? p.id === editor.id
            : !plans.some((old) => old.id === p.id) && p.assignment === member.id,
        );
        if (saved) open({ assignment: member.id, id: saved.id, draft: data.draft, version: saved.version });
      }
      return true;
    }
    return (
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Kế hoạch của {member.memberName}</h2>
        {api.error && <p role="alert">{api.error}</p>}
        <Planner
          j={j}
          setup={{ editing: !!plan, resume: !!editor.draft }}
          today={today}
          save={() => false}
          trainer={submit}
          options={{ all, saved: [], recent: [] }}
          cancel={() => open(undefined)}
          finish={() => open(undefined)}
        />
      </section>
    );
  }
  return (
    <Card className="p-5">
      <CardTitle>Hội viên của tôi · Goals & Phases</CardTitle>
      {api.error && <p role="alert">{api.error}</p>}
      <details>
        <summary className="cursor-pointer">Mời hội viên</summary>
        <div className="mt-3 space-y-3">
          <CardDescription>
            Chọn ngày kết thúc phụ trách. Mã dùng một lần, có hiệu lực tối đa 24 giờ.
          </CardDescription>
          <DatePicker min={iso(today)} value={expiry || iso(today + 29 * day)} onValueChange={setExpiry} />
          <div className={actions}>
            <Button
              disabled={api.pending}
              onClick={async () => {
                const result = await api.run({
                  action: "invite",
                  expires: expiry ? parse(expiry) : today + 29 * day,
                });
                if (result?.code) setInvite(result.code);
              }}
            >
              Tạo mã mời
            </Button>
          </div>
          {invite && <Input aria-label="Mã mời" value={invite} readOnly onFocus={(e) => e.target.select()} />}
        </div>
      </details>
      <div className="flex flex-wrap gap-2">
        {assignments.map((a) => (
          <Button key={a.id} variant={member === a ? "default" : "outline"} onClick={() => select(a.id)}>
            {a.memberName}
          </Button>
        ))}
      </div>
      {member ? (
        <>
          <CardDescription>Phụ trách đến {iso(member.expires - 1)}</CardDescription>
          {!!api.data?.templates?.length && (
            <details className={box}>
              <summary className="cursor-pointer">Mẫu kế hoạch của tôi</summary>
              {api.data.templates.map(({ id, plan }) => (
                <div key={id} className={actions}>
                  <span className="mr-auto">
                    {plan.goal.name} · {plan.phases.length} Phase
                  </span>
                  <Button
                    variant="outline"
                    onClick={async () => {
                      if (await ask("Xóa mẫu này?")) await api.run({ action: "deleteTemplate", id });
                    }}
                  >
                    Xóa mẫu
                  </Button>
                  <Button
                    onClick={() => open({ assignment: member.id, version: 0, draft: copyPlan(plan, today) })}
                  >
                    Dùng mẫu
                  </Button>
                </div>
              ))}
            </details>
          )}
          {plans.map((r) => {
            const source = r.proposal ?? r.approved;
            return (
              <div className={box} key={r.id}>
                <Badge>
                  {r.closed ? "Hoàn thành" : r.draft ? "Bản nháp" : r.decision ? labels[r.decision] : ""}
                </Badge>
                {r.approved && <PlanDetails plan={r.approved} />}
                {r.proposal && <PlanDetails plan={r.proposal} />}
                {r.draft && <p>{r.draft.goal.name || "Chưa đặt tên"}</p>}
                {r.approved && <TrainerJournal api={api} record={r} today={today} />}
                <Messages api={api} record={r} trainer />
                {source && (
                  <details>
                    <summary className="cursor-pointer">
                      Lưu mẫu từ {r.approved ? "lịch đã duyệt" : "đề xuất"}
                    </summary>
                    <CardDescription>
                      Giữ lịch tập, dinh dưỡng và thói quen. Đặt lại số đo, mức tạ, tên và ngày. Kiểm tra lại
                      các chỉ tiêu trước khi gửi.
                    </CardDescription>
                    <form
                      className={actions}
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const form = e.currentTarget;
                        const text = String(new FormData(form).get("name")).trim();
                        if (text && (await api.run({ action: "template", id: r.id, text }))) form.reset();
                      }}
                    >
                      <Input name="name" required maxLength={100} placeholder="Tên mẫu" />
                      <Button type="submit" disabled={api.pending}>
                        Lưu mẫu
                      </Button>
                    </form>
                  </details>
                )}
                {!r.closed && (
                  <div className={actions}>
                    <Button
                      variant="outline"
                      onClick={() => {
                        const draft =
                          r.draft ??
                          (source
                            ? {
                                ...source,
                                editing: !!r.approved,
                                originalStart: r.approved?.goal.start,
                                mode: "count" as const,
                                amount: source.phases.length,
                                index: 0,
                                weekday: 0,
                                step: 0,
                              }
                            : undefined);
                        open({ assignment: member.id, id: r.id, draft, version: r.version });
                      }}
                    >
                      {r.draft ? "Tiếp tục thiết lập" : "Chỉnh sửa kế hoạch"}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
          <div className={actions}>
            <Button onClick={() => open({ assignment: member.id, version: 0 })}>+ Tạo kế hoạch</Button>
          </div>
        </>
      ) : (
        <CardDescription>Chưa có hội viên đang kết nối.</CardDescription>
      )}
    </Card>
  );
}
