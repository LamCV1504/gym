"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-time-picker";
import { Textarea } from "@/components/ui/textarea";
import { useConfirmation } from "@/components/ui/form-feedback";
import { EmptyArt } from "@/components/common/empty-art";
import { day } from "../classes/schedule";
import { useClasses } from "../classes/hooks/use-classes";
import { useProfileStore } from "../profile/hooks/useProfile";
import { Field } from "./fields";
import { activePhases, archive, iso, parse, type Body, type Phase, type Journal, type Goal } from "./model";
import {
  type Builder,
  type Metric,
  blankPhase,
  distribute,
  metrics,
  periods,
  progress,
  sessionTargets,
  validMetrics,
} from "./planning";
import { PhaseConfig, actions } from "./phase-config";
import type { ExerciseOptions } from "./exercise-form";
import {useAuthStore} from "@/stores/auth-store";
import {copyPlan,identify,phaseLocked,type Plan} from "./coaching";
import type { Save } from "./use-journal";

export type Setup = { template?:Plan; editing: boolean; initial?: Goal; source?: Phase; append?: boolean; resume?: boolean };
const lengthOf = (p: { start: number; end: number }) => 1 + (p.end - p.start) / day;
function PhaseNavigation({ back, next }: { back?: () => void; next?: () => void }) {
  const { tr } = useClasses();
  const previousLabel = tr("Quay lại", "Back", "戻る");
  const nextLabel = tr("Tiếp tục", "Next", "次へ");
  return (
    <div className="flex items-center justify-between gap-2 border-t pt-4">
      <h3 className="font-semibold">{tr("Kế hoạch", "Plan", "計画")}</h3>
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="icon" disabled={!back} onClick={back} aria-label={previousLabel} title={previousLabel}>
          <ChevronLeft />
        </Button>
        <Button type="button" variant="outline" size="icon" disabled={!next} onClick={next} aria-label={nextLabel} title={nextLabel}>
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
const unit = { weight: "kg", fat: "%", muscle: "kg", waist: "cm" };

export function Planner({
  setup,
  trainer,
  j,
  today,
  save,
  options,
  cancel,
  finish,
}: {
  setup: Setup;
  trainer?:(command:{plan:Plan}|{draft:Builder})=>Promise<boolean>;
  j: Journal;
  today: number;
  save: Save;
  options: ExerciseOptions;
  cancel: () => void;
  finish: () => void;
}) {
  const { tr } = useClasses();
  const { t } = useTranslation();
  const ask = useConfirmation();
  const memberId=useAuthStore(s=>s.user?.id);
  const profile = useProfileStore((s) => trainer?undefined:s.profile);
  const active = activePhases(j);
  const phaseName = (i: number) => tr("Giai đoạn", "Phase", "フェーズ") + " " + (i + 1);
  const [state, set] = useState<Builder>(() => {
    if (setup.resume && j.builder) return j.builder;
    const editing = setup.editing;
    const start = Math.max(today, (j.phases.at(-1)?.end ?? 0) + day);
    if(setup.template){
      const copy=copyPlan(setup.template,start);
      if(setup.template===j.paused)copy.resumedAt=j.paused.since;
      return copy;
    }
    const last = Object.keys(j.body)
      .map(Number)
      .filter((d) => d <= today)
      .sort((a, b) => b - a)[0];
    const baseline = j.body[last] ?? {
      weight: profile?.weight || 0,
      muscle: 0,
      fat: profile?.bodyFat || 0,
      waist: profile?.waist || 0,
    };
    let goal = setup.initial ??
      (editing ? j.goal : undefined) ?? {
        name: "",
        start,
        end: start + 83 * day,
        baseline,
        target: { weight: profile?.targetWeight || 0, muscle: 0, fat: 0 },
      };
    let phases = editing ? [...active] : [];
    if (setup.resume && j.goalDraft && j.draft) phases = [...(j.pending ?? []), j.draft];
    let index = Math.max(
      0,
      phases.findIndex((p) => p.start === setup.source?.start),
    );
    if (setup.append) {
      const from = Math.max(goal.start, start);
      const end =
        setup.source === j.draft && setup.source
          ? setup.source.end
          : from + ((setup.source ? lengthOf(setup.source) : 28) - 1) * day;
      const extra = setup.source
        ? { ...setup.source, start: from, end, startedAt: undefined, revisions: undefined }
        : blankPhase(from, end, phaseName(phases.length));
      goal = { ...goal, end: Math.max(goal.end, end) };
      index = phases.length;
      phases.push({ ...extra, goal: extra.goal || phaseName(index) });
      if (!setup.source) phases = distribute(goal, phases, index);
    }
    if (!phases.length) {
      phases = distribute(
        goal,
        periods(goal.start, goal.end, "count", Math.min(3, lengthOf(goal))).map((p, i) =>
          blankPhase(p.start, p.end, phaseName(i)),
        ),
      );
    }
    return {
      editing,
      goal,
      phases,
      index,
      step: 0,
      weekday: 0,
      mode: "count",
      amount: phases.length,
      originalStart: editing ? j.goal?.start : undefined,
    };
  });
  const [ownsDraft, own] = useState(!!setup.resume);
  const [message, report] = useState("");
  const [reflow, redistribute] = useState(true);
  const { goal, phases, index, step, weekday, editing, amount, mode } = state;
  const [emptyField, setEmptyField] = useState<Builder["mode"]>();
  const phase = phases[index];
  const total = lengthOf(goal);
  const locked = editing
    ? active.filter(
        (p) => phaseLocked(p,today) || j.reviews?.[p.start],
      ).length
    : 0;
  const labels = {
    weight: t("home.analysis.weight"),
    muscle: t("home.analysis.smm"),
    fat: t("home.analysis.bodyFat"),
    waist: t("home.analysis.waist"),
  };
  const prev: Body = index ? phases[index - 1] : goal.baseline;
  const baseWeight = (i: number) =>
    (i && phases[i - 1]?.weight) || goal.baseline.weight || profile?.weight || 0;
  const hasDates = total > 0 && amount > 0;
  function update(patch: Partial<Builder>) {
    set({ ...state, ...patch });
    report("");
  }
  function choose(i: number, next = 0) {
    if (i !== index) redistribute(true);
    update({ index: i, step: next, weekday: 0 });
  }
  function replace(p: Phase) {
    update({ phases: phases.map((old, i) => (i === index ? p : old)) });
  }
  async function split(g: Goal, m = mode, n = amount) {
    const from = locked ? active[locked - 1].end + day : g.start;
    const rest = m === "count" ? n - locked : n;
    const dates = periods(from, g.end, m, rest);
    if (
      (locked && g.start !== goal.start) ||
      (!dates.length && !(locked && from === g.end + day && n === locked))
    ) {
      report(
        tr(
          "Kiểm tra thời gian và số giai đoạn. Mỗi giai đoạn cần ít nhất một ngày.",
          "Check dates and phase count.",
          "期間とフェーズ数を確認してください。",
        ),
      );

      return;
    }
    const count = dates.length + locked;
    const changed = phases
      .slice(locked)
      .some((p, i) => !dates[i] || dates[i].start !== p.start || dates[i].end !== p.end);
    if (
      changed &&
      phases
        .slice(locked)
        .some(
          (p, i) =>
            p.splits?.some((s) => s !== "auto") ||
            p.week.some((r) => r.length) ||
            p.manual?.length ||
            progress(p).some(Boolean) ||
            (!dates[i] && p.goal !== phaseName(i + locked)),
        )
    ) {
      if (
        !(await ask(
          tr(
            "Chia lại thời gian? Các giai đoạn được giữ theo thứ tự. Giai đoạn dư sẽ bị bỏ.",
            "Redistribute dates? Extra phases will be removed.",
            "再分割すると余分なフェーズは削除されます。",
          ),
        ))
      ) {

        return;
      }
    }
    const next = [
      ...phases.slice(0, locked),
      ...dates.map((d, i) => {
        const p = phases[i + locked];
        return p ? { ...p, ...d } : blankPhase(d.start, d.end, phaseName(i + locked));
      }),
    ];

    update({
      goal: g,
      mode: m,
      amount: n,
      phases: distribute(g, next, locked),
      index: Math.min(index, count - 1),
      weekday: 0,
    });
  }
  function append() {
    redistribute(true);
    const start = Math.max(today, goal.end + day);
    const end = start + (lengthOf(phases.at(-1)!) - 1) * day;
    const next = { ...goal, end };
    const count = phases.length + 1;

    update({
      goal: next,
      index: count - 1,
      step: 0,
      weekday: 0,
      mode: "count",
      amount: count,
      phases: distribute(next, [...phases, blankPhase(start, end, phaseName(count - 1))], locked),
    });
  }
  function metricInput(k: Metric, body: Body, change: (n: number) => void, label: string) {
    return (
      <Input
        aria-label={label + " " + labels[k]}
        type="number"
        min={0}
        step="any"
        max={k === "fat" ? 100 : undefined}
        value={body[k] || ""}
        onChange={(e) => {
          if (e.target.validity.valid) change(+e.target.value);
        }}
      />
    );
  }
  function changeMetric(key: "baseline" | "target", k: Metric, n: number) {
    const next = { ...goal, [key]: { ...goal[key], [k]: n } };
    update({ goal: next, phases: distribute(next, phases, locked, [k]) });
  }
  function updatePhase(p: Phase) {
    const changed = metrics.filter((k) => p[k] !== phase[k]);
    if (p.start > p.end || p.start < (phases[index - 1]?.end + day || goal.start) || p.end > (phases[index + 1]?.start - day || goal.end)) return;
    const manual = [...new Set([...(p.manual ?? []), ...changed])];
    const next = phases.map((old, i) => (i === index ? { ...p, manual } : old));
    const datesChanged = p.start !== phase.start || p.end !== phase.end;
    update({
      phases: reflow ? distribute(goal, next, locked, datesChanged ? metrics : changed) : next,
    });
  }
  async function persist(draft: boolean) {
    if (draft) {
      if (
        j.builder &&
        !ownsDraft &&
        !(await ask(tr("Thay thế bản nháp đã lưu?", "Replace saved draft?", "下書きを上書きしますか？")))
      )
        return;
      if (trainer?await trainer({draft:state}):save({ ...j, builder: state })) {
        own(true);
        report(tr("Đã lưu nháp", "Draft saved", "保存しました"));
      }
      return;
    }
    if (!goal.name.trim() || !validMetrics(goal.baseline, goal.target) || !hasDates) {
      report(
        tr(
          "Nhập tên, thời gian và ít nhất một cặp chỉ số hợp lệ.",
          "Enter a name, dates and matching metrics.",
          "名前・期間・指標を確認してください。",
        ),
      );
      return;
    }
    if (editing && state.originalStart !== j.goal?.start) {
      report(tr("Mục tiêu đã thay đổi.", "Goal changed.", "目標が変わりました。"));
      return;
    }
    const others = editing ? j.phases.filter((p) => !active.includes(p)) : j.phases;
    const result: Phase[] = [];
    for (const [i, p] of phases.entries()) {
      const original = editing ? active.find((v) => v.start === p.start) : undefined;
      if (editing && i < locked && (!original || active[i].start !== p.start || original.end !== p.end)) {
        report(
          tr(
            "Kế hoạch đã thay đổi từ khi lưu nháp. Mở lại mục tiêu hiện tại.",
            "Plan changed since this draft. Reopen the goal.",
            "計画が変更されました。",
          ),
        );
        return;
      }
      if (
        !p.goal.trim() ||
        p.start < goal.start ||
        p.end > goal.end ||
        lengthOf(p) > 366 ||
        lengthOf(p) < 1 ||
        (i > 0 && phases[i - 1].end >= p.start) ||
        others.some((v) => v.start <= p.end && p.start <= v.end)
      ) {
        choose(i);
        report(
          tr(
            "Kiểm tra tên, ngày và khoảng trùng. Tối đa 366 ngày mỗi Phase.",
            "Check phase dates and overlaps (366 days max).",
            "フェーズの期間を確認してください。",
          ),
        );
        return;
      }
      if (original && (i<locked || j.reviews?.[p.start])) {
        result.push(original);
        continue;
      }
      if (original && JSON.stringify(p) === JSON.stringify(original)) {
        result.push(original);
        continue;
      }
      const targets = sessionTargets(p, baseWeight(i));
      const missing = progress({ ...p, targets }).indexOf(false);
      if (missing >= 0) {
        choose(i, missing);
        report(
          tr(
            "Cần hoàn tất bước này trước khi lưu kế hoạch.",
            "Complete this step before saving.",
            "このステップを完了してください。",
          ),
        );
        return;
      }
      const from = Math.max(today, p.start);
      const revisions =
        original?.targets && p.start < today
          ? [
              ...(original.revisions ?? [{ from: p.start, targets: original.targets }]).filter(
                (v) => v.from < from,
              ),
              { from, targets },
            ]
          : [{ from: p.start, targets }];
      result.push({ ...p, startedAt: original?.startedAt, targets, revisions });
    }
    if(editing&&result.length<locked){report("Không thể bỏ Phase đã bắt đầu.");return}
    if(trainer){
      if(await trainer({plan:{goal,phases:result}}))finish();
      return;
    }
    if(j.goal?.source==="TRAINER"||(!editing&&j.goal&&j.goal.end>=goal.start)){
      report(tr("Kế hoạch đang áp dụng bị trùng thời gian. Hãy điều chỉnh ngày.","Plan dates overlap.","期間が重複しています。"));return
    }
    if (
      !editing &&
      j.goal &&
      !(await ask(
        tr(
          "Lưu kế hoạch mới và chuyển mục tiêu hiện tại vào lịch sử?",
          "Archive current goal and save new plan?",
          "現在の目標を履歴に移しますか？",
        ),
      ))
    )
      return;
    const base = editing ? j : archive(j, today);
    const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join("");
    const approved=identify({goal:{...goal,memberId,trainerName:undefined,trainerId:undefined,name:goal.name.trim(),source:"SELF",approvedAt:Date.now()},phases:result},editing&&j.goal?.id?j.goal.id:uid(),uid);
    if (
      save({
        ...base,
        goal:approved.goal,
        paused: state.resumedAt === j.paused?.since ? undefined : j.paused,
        builder: ownsDraft ? undefined : j.builder,
        ...(setup.resume && !j.builder ? { draft: undefined, pending: undefined, goalDraft: undefined } : {}),
        phases: [...others, ...approved.phases].sort((a, b) => a.start - b.start),
      })
    )
      finish();
  }
  const baseline = tr("Hiện tại", "Current", "現在");
  const target = tr("Mục tiêu", "Target", "目標");
  const startLabel = tr("Bắt đầu", "Start", "開始");
  const endLabel = tr("Kết thúc", "End", "終了");
  const days = tr("ngày", "days", "日");
  const detailId = useId();
  const draftOnly = j.goal?.source === "TRAINER" && !trainer;
  const last = index === phases.length - 1;
  const completed = editing && index<locked;
  const canEditDates = index >= locked;
  const lengths = phases.slice(locked).map(lengthOf);
  const duration = lengths.length ? Math.max(...lengths) : 0;
  const shortest = lengths.length ? Math.min(...lengths) : 0;
  return (
    <div className="@container space-y-5 pt-px pb-36 sm:pb-24">
      <Card surface="glass" role="region" aria-labelledby={detailId + "-general"} className="min-w-0 p-4">
        <h2 id={detailId + "-general"} className="text-lg font-semibold">{tr("Thông tin chung", "General information", "基本情報")}</h2>
        <div className="grid gap-4 md:grid-cols-2">
            <Field>
            {tr("Tên mục tiêu", "Goal name", "目標名")}
            <Input
              name="goalName"
              value={goal.name}
              onChange={(e) => update({ goal: { ...goal, name: e.target.value } })}
            />
          </Field>
          <Field>
            {tr("Mô tả", "Description", "説明")}
            <Textarea name="description" maxLength={1000} className="resize-y"
              value={goal.description ?? ""}
              onChange={(e) => update({ goal: { ...goal, description: e.target.value } })} />
          </Field>
        </div>
        <fieldset className="border-t pt-3">
          <legend className="pr-3 font-semibold">{tr("Chỉ số mục tiêu", "Goal metrics", "目標値")}</legend>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((k) => (
              <div key={k} data-surface="inset" className="min-w-0 space-y-2 rounded-xl p-3">
                <p className="text-sm font-medium">{labels[k]} ({unit[k]})</p>
                <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                  <Field className="min-w-0 text-xs text-muted-foreground">
                    {baseline}
                    {metricInput(k, goal.baseline, (n) => changeMetric("baseline", k, n), baseline)}
                  </Field>
                  <span aria-hidden className="self-end pb-1 text-primary-text">→</span>
                  <Field className="min-w-0 text-xs text-muted-foreground">
                    {target}
                    {metricInput(k, goal.target, (n) => changeMetric("target", k, n), target)}
                  </Field>
                </div>
              </div>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 border-t pt-4 sm:grid-cols-2 xl:grid-cols-4">
            <Field>
              {startLabel}
              <DatePicker
                disabled={!!locked}
                value={iso(goal.start)}
                onValueChange={(v) => {
                  const start = parse(v);
                  void split({
                    ...goal,
                    start,
                    end: start > goal.end ? start + (total - 1) * day : goal.end,
                  });
                }}
              />
            </Field>
            <Field>
              {endLabel}
              <DatePicker
                min={iso(goal.start)}
                value={iso(goal.end)}
                onValueChange={(v) => split({ ...goal, end: parse(v) })}
              />
            </Field>
            {(["count", "duration"] as const).map((key) => (
              <Field key={key}>
                {key === "count" ? tr("Số giai đoạn", "Phase count", "フェーズ数") : tr("Số ngày mỗi Phase", "Days per phase", "フェーズ日数")}
                <Input type="number" min={key === "count" ? locked + 1 : 1} max={total}
                  value={emptyField === key ? "" : key === "count" ? phases.length : duration || ""}
                  onChange={(e) => {
                    const field = e.currentTarget;
                    setEmptyField(field.value ? undefined : key);
                    if (field.value && field.validity.valid) void split(goal, key, field.valueAsNumber);
                  }}
                  onBlur={() => setEmptyField(undefined)}
                />
              </Field>
            ))}
        </div>
        <p className="text-sm text-muted-foreground">
          {total} {days} · {phases.length} Phase
          {!!duration && <> · {shortest === duration ? duration : `${shortest}–${duration}`} {days}/Phase</>}
        </p>
      </Card>
        <div className="min-w-0 space-y-4">
          {!phase || !hasDates ? (
            <Card className="p-8">
              <EmptyArt
                text={tr(
                  "Nhập thời gian và số giai đoạn để tạo kế hoạch.",
                  "Enter dates and phase count.",
                  "期間とフェーズ数を入力してください。",
                )}
              />
            </Card>
          ) : (
            <div className="grid items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
              <aside className="min-w-0 space-y-3">
                <CardTitle>
                  {tr("Các giai đoạn", "Phases", "フェーズ")} · {phases.length}
                </CardTitle>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                  {phases.map((p, i) => (
                    <button
                      type="button"
                      key={i}
                      aria-controls={detailId}
                      aria-pressed={index === i}
                      onClick={() => choose(i)}
                      className="relative min-w-0 cursor-pointer rounded-xl border bg-card/60 lg:aria-pressed:after:absolute lg:aria-pressed:after:left-full lg:aria-pressed:after:top-1/2 lg:aria-pressed:after:h-px lg:aria-pressed:after:w-[calc(1.25rem+1px)] lg:aria-pressed:after:bg-primary p-3 transition-colors hover:border-primary/60 text-left aria-pressed:border-primary aria-pressed:bg-primary/10"
                    >
                      <strong className="flex items-center gap-2">
                        <span className="text-xs tabular-nums text-primary-text">{String(i + 1).padStart(2, "0")}</span>
                        <span className="truncate">{p.goal || phaseName(i)}</span>
                      </strong>
                      <span className="text-xs text-muted-foreground">
                        {iso(p.start).slice(5)} → {iso(p.end).slice(5)} · {lengthOf(p)} {days}
                      </span>
                      <span className="mt-3 flex gap-1">
                        {progress(p).map((done, n) => (
                          <span
                            key={n}
                            className={"h-1 flex-1 rounded-full " + (done ? "bg-primary" : "bg-muted")}
                          />
                        ))}
                      </span>
                    </button>
                  ))}
                  <button type="button" onClick={append}
                    className="min-h-16 cursor-pointer rounded-xl border border-dashed border-primary/50 p-3 text-sm font-medium text-primary-text hover:bg-primary/10">
                    + {tr("Thêm Phase", "Add phase", "フェーズ追加")}
                  </button>
                </div>
              </aside>
              <Card id={detailId} role="region" aria-labelledby={detailId + "-title"} surface="glass" className="min-w-0 self-stretch p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 id={detailId + "-title"} className="flex min-w-0 items-center gap-2 text-base font-semibold">
                      <span className="rounded-lg bg-primary/15 px-2 py-1 text-sm tabular-nums text-primary-text">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0 break-words">{phase.goal || phaseName(index)}</span>
                    </h2>
                    <CardDescription className="ml-auto text-right tabular-nums">
                      {iso(phase.start)} → {iso(phase.end)} · {lengthOf(phase)} {days}
                    </CardDescription>
                  </div>
                  {!completed && (
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr]">
                      <Field>
                        {tr("Tên giai đoạn", "Phase name", "フェーズ名")}
                        <Input value={phase.goal} onChange={(e) => replace({ ...phase, goal: e.target.value })} />
                      </Field>
                      <Field>
                        {startLabel}
                        <DatePicker
                          disabled={!canEditDates}
                          max={iso(phase.end)}
                          min={iso(phases[index - 1]?.end + day || goal.start)}
                          value={iso(phase.start)}
                          onValueChange={(v) => updatePhase({ ...phase, start: parse(v) })}
                        />
                      </Field>
                      <Field>
                        {endLabel}
                        <DatePicker
                          disabled={!canEditDates}
                          min={iso(phase.start)}
                          max={iso(phases[index + 1]?.start - day || goal.end)}
                          value={iso(phase.end)}
                          onValueChange={(v) => updatePhase({ ...phase, end: parse(v) })}
                        />
                      </Field>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                    {metrics.map((k) => {
                      const delta = Number(((phase[k] || 0) - (prev[k] || 0)).toFixed(2));
                      return (
                        <div key={k} className="min-w-0 space-y-1">
                          <CardDescription>{labels[k]} ({unit[k]})</CardDescription>
                          {completed ? <strong>{phase[k] || "—"} {unit[k]}</strong> :
                            metricInput(k, phase, (n) => updatePhase({ ...phase, [k]: n }), phase.goal + " (" + unit[k] + ")")}
                          {!!phase[k] && !!prev[k] && (
                            <small className="text-primary-text">
                              {delta > 0 ? "+" : ""}
                              {delta} {k === "fat" ? "pp" : unit[k]}
                            </small>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {!completed && (
                    <div className={actions}>
                      {!last && (
                        <label className="flex gap-2">
                          <input type="checkbox" checked={reflow} onChange={(e) => redistribute(e.target.checked)} />
                          {tr(
                            "Phân bổ lại chỉ số các Phase tiếp theo",
                            "Redistribute following milestones",
                            "以降の目標を再配分",
                          )}
                        </label>
                      )}
                      {!!phase.manual?.length && canEditDates && (
                        <Button
                          variant="ghost"
                          onClick={() =>
                            update({
                              phases: distribute(
                                goal,
                                phases.map((p, i) => (i === index ? { ...p, manual: [] } : p)),
                                locked,
                              ),
                            })
                          }
                        >
                          {tr("Đặt lại", "Reset", "リセット")}
                        </Button>
                      )}
                    </div>
                  )}
                <PhaseNavigation
                  back={!completed && step > 0 ? () => update({ step: step - 1 }) : index > 0 ? () => choose(index - 1, 2) : undefined}
                  next={!completed && step < 2 ? () => update({ step: step + 1 }) : !last ? () => choose(index + 1) : undefined}
                />
                {completed ? (
                  <CardDescription>
                    {tr(
                      "Giai đoạn đã bắt đầu. Kế hoạch được khóa để giữ lịch sử.",
                      "Past phase preserved.",
                      "履歴を保持しています。",
                    )}
                  </CardDescription>
                ) : (
                  <PhaseConfig
                    key={index}
                    phase={{ ...phase, targets: sessionTargets(phase, baseWeight(index)) }}
                    weight={baseWeight(index)}
                    previous={phases[index - 1]}
                    locked={index < locked}
                    {...{ options, step, weekday }}
                    update={replace}
                    pick={(weekday) => update({ weekday })}
                    go={(step) => update({ step })}
                  />
                )}
              </Card>
            </div>
          )}
        </div>
      <footer className="planner-footer fixed bottom-0 w-[100cqw] z-20 flex flex-wrap items-center justify-end gap-2 border-t py-3">
        <span role="status" className="mr-auto min-w-0 text-sm empty:hidden">
          {message || (draftOnly && tr("Chỉ lưu nháp khi kế hoạch PT đang hoạt động.", "Only drafts can be saved during an active PT plan.", "PT計画中は下書きのみ保存できます"))}
        </span>
        <Button type="button" variant="ghost" onClick={cancel}>
          {tr("Hủy", "Cancel", "キャンセル")}
        </Button>
        <Button type="button" variant="secondary" onClick={() => persist(true)}>
          {tr("Lưu nháp", "Save draft", "下書き保存")}
        </Button>
        <Button type="button" disabled={draftOnly} onClick={() => persist(false)}>
          {trainer ? tr("Gửi hội viên xác nhận", "Send for approval", "承認依頼") : tr("Hoàn thành", "Complete", "完了")}
        </Button>
      </footer>
    </div>
  );
}
