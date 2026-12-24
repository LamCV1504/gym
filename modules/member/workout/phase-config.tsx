import { useState } from "react";
import { useConfirmation } from "@/components/ui/form-feedback";
import { EmptyArt } from "@/components/common/empty-art";
import { Button } from "@/components/ui/button";
import { Card, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useClasses } from "../classes/hooks/use-classes";
import { day, format } from "../classes/schedule";
import { Field } from "./fields";
import { ExerciseForm, type ExerciseOptions } from "./exercise-form";
import { applySplits, splitLabels, weeklySplits, type Split } from "./workout-splits";
import { ExercisePicker } from "./exercise-picker";
import { TargetsEditor, PlanSummary } from "./phase-panels";
import { emptyPlan, progress, sessionTargets } from "./planning";
import type { Phase, Targets, Row } from "./model";

export const popup =
  "top-1/2 left-1/2 w-[min(34rem,calc(100vw-2rem))] max-h-[90dvh] -translate-x-1/2 -translate-y-1/2 rounded-2xl border p-5 space-y-4";
export const actions = "flex flex-wrap justify-end gap-2";
export function PhaseConfig({
  phase,
  weight,
  options,
  update,
  step,
  weekday,
  pick,
  go,
  locked,
  previous,
}: {
  phase: Phase;
  weight: number;
  options: ExerciseOptions;
  update: (p: Phase) => void;
  step: number;
  weekday: number;
  pick: (i: number) => void;
  go: (i: number) => void;
  locked: boolean;
  previous?: Phase;
}) {
  const { tr, locale } = useClasses();
  const ask = useConfirmation();
  const [modal, show] = useState(false);
  const [draft, setDraft] = useState<Targets>(emptyPlan);
  const t = phase.targets ?? emptyPlan();
  const rows = phase.week[weekday];
  const splits = phase.week.map((_, i) => phase.splits?.[i] ?? "auto");
  const split = splits[weekday];
  const done = progress(phase);
  const labels = [
    tr("Tập luyện", "Training", "運動"),
    tr("Dinh dưỡng", "Nutrition", "栄養"),
    tr("Thói quen", "Habits", "習慣"),
  ];
  const kind = step === 1 ? "nutrition" : "habits";
  const add = tr("Thêm bài tập", "Add exercise", "種目を追加");
  const edit = tr("Thiết lập", "Configure", "設定");
  const close = () => show(false);
  function change(p: Phase) {
    update({ ...p, targets: sessionTargets(p, weight) });
  }
  function patch(fields: Partial<Phase>) {
    change({ ...phase, ...fields });
  }
  function targets(fields: Partial<Targets>) {
    patch({ targets: { ...t, ...fields } });
  }
  function flag(key: "autoBurn" | "autoTime", value: boolean) {
    return phase.week.map((_, i) => (i === weekday ? value : !!t[key]?.[i]));
  }
  async function setSplits(next: Split[]) {
    const cleared = next.flatMap((s, i) =>
      s === "rest" && (phase.week[i].length || t.aerobic[i] || t.duration[i] || t.burn[i])
        ? [format(phase.start + i * day, locale, { weekday: "short" })]
        : [],
    );
    if (
      cleared.length &&
      !(await ask(
        tr(
          "Chuyển sang Rest sẽ xóa bài tập, thời lượng và kcal trong kế hoạch của các ngày sau. Tiếp tục?",
          "Rest clears exercises, time and kcal from the plan for these days. Continue?",
          "休養日に変更すると次の日の予定が削除されます。続行しますか？",
        ) +
          " " +
          cleared.join(", "),
      ))
    )
      return;
    change(applySplits(phase, t, next));
  }
  function setRows(next: Row[]) {
    const week = phase.week.map((r, i) => (i === weekday ? next : r));
    change({
      ...phase,
      week,
      targets: {
        ...t,
        autoBurn: flag("autoBurn", !!t.autoBurn?.[weekday] || !t.burn[weekday]),
        autoTime: flag("autoTime", !!t.autoTime?.[weekday] || !t.duration[weekday]),
      },
    });
    close();
  }
  const fields = {
    duration: tr("Tổng phút", "Total min", "合計分"),
    aerobic: "Cardio (min)",
    burn: t.autoBurn?.[weekday] ? "≈ kcal" : "kcal",
  };
  const week = phase.week.slice(0, 1 + (phase.end - phase.start) / day);
  return (
    <Card className="p-4">
      <nav className="grid grid-cols-3 gap-1">
        {labels.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => go(i)}
            aria-current={step === i ? "step" : undefined}
            className={`border-t-4 pt-3 text-sm font-medium ${step === i ? "border-primary text-primary-text" : done[i] ? "border-primary/50" : "border-muted text-muted-foreground"}`}
          >
            {done[i] ? "✓" : i + 1} {label}
          </button>
        ))}
      </nav>
      {!step ? (
        renderTraining()
      ) : done[step] ? (
        <PlanSummary phase={phase} kind={step === 1 ? "food" : "recovery"} />
      ) : (
        <EmptyArt
          text={
            step === 1
              ? tr(
                  "Chưa thiết lập dinh dưỡng cho giai đoạn này.",
                  "No nutrition plan yet.",
                  "栄養目標が未設定です。",
                )
              : tr("Chưa thiết lập thói quen cho giai đoạn này.", "No habits yet.", "習慣が未設定です。")
          }
        />
      )}
      <div className={actions}>
        {previous && (!locked || step > 0) && (
          <Button
            variant="outline"
            onClick={async () => {
              if (
                done[step] &&
                !(await ask(
                  tr(
                    "Thay cấu hình bước này bằng dữ liệu Phase trước?",
                    "Replace this step with the previous phase settings?",
                    "前の設定に置き換えますか？",
                  ),
                ))
              )
                return;
              const from = structuredClone(previous);
              const src = from.targets ?? emptyPlan();
              if (!step)
                change({
                  ...phase,
                  week: from.week,
                  splits: from.splits,
                  frequency: from.frequency,
                  adherence: from.adherence,
                  cardio: from.cardio,
                  targets: {
                    ...t,
                    duration: src.duration,
                    aerobic: src.aerobic,
                    burn: src.burn,
                    increase: src.increase,
                    autoBurn: src.autoBurn,
                    autoTime: src.autoTime,
                  },
                });
              else if (step === 1) targets({ training: src.training, rest: src.rest });
              else targets({ habits: src.habits, schedule: src.schedule });
            }}
          >
            {tr("Sao chép từ Phase trước", "Copy previous phase", "前フェーズからコピー")}
          </Button>
        )}
        {step > 0 && (
          <Button
            variant="secondary"
            onClick={() => {
              setDraft(t);
              show(true);
            }}
          >
            {edit}
          </Button>
        )}
      </div>
      <Dialog open={modal} onOpenChange={show}>
        <DialogContent className={popup}>
          <DialogTitle className="font-semibold">{step ? labels[step] : add}</DialogTitle>
          {!step ? (
            <ExerciseForm
              split={split}
              options={options}
              weight={weight}
              rows={rows}
              apply={setRows}
              cancel={close}
            />
          ) : (
            <TargetsEditor kind={kind} start={phase.start} value={draft} set={setDraft} />
          )}
          {!!step && (
            <div className={actions}>
              <Button variant="ghost" onClick={close}>
                {tr("Hủy", "Cancel", "キャンセル")}
              </Button>
              {!!step && (
                <Button
                  onClick={() => {
                    targets(draft);
                    close();
                  }}
                >
                  {tr("Lưu", "Save", "保存")}
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );

  function renderTraining() {
    return (
      <>
        <div className="grid gap-3 sm:grid-cols-3">
          {(["frequency", "cardio", "adherence"] as const).map((key, i) => (
            <Field key={key}>
              {[tr("Buổi/tuần", "Sessions/week", "回/週"), "Cardio min / 7d", "Adherence %"][i]}
              <Input
                type="number"
                min={0}
                max={[7, 10080, 100][i]}
                value={phase[key] || ""}
                onChange={(e) => {
                  if (e.target.validity.valid) patch({ [key]: +e.target.value });
                }}
              />
            </Field>
          ))}
        </div>
        {!locked && week.length === 7 && (
          <div className="space-y-2">
            <CardDescription>
              {tr(
                "Mẫu lịch tuần · theo thứ tự từ ngày đầu Phase",
                "Weekly templates · from phase start",
                "週間テンプレート・フェーズ初日から",
              )}
            </CardDescription>
            <div className="flex flex-wrap gap-2">
              {weeklySplits.map((template) => (
                <Button
                  key={template.name}
                  size="sm"
                  variant="outline"
                  title={template.days.map((key) => splitLabels[key]).join(" → ")}
                  onClick={() => setSplits(template.days)}
                >
                  {template.name}
                </Button>
              ))}
            </div>
          </div>
        )}
        <div className="grid grid-cols-3 gap-1 sm:grid-cols-4 2xl:grid-cols-7">
          {week.map((sets, i) => (
            <Button
              key={i}
              size="sm"
              className="h-auto min-w-0 flex-col gap-1 py-2"
              aria-pressed={weekday === i}
              variant={weekday === i ? "default" : "outline"}
              onClick={() => pick(i)}
            >
              <span>
                {format(phase.start + i * day, locale, { weekday: "short" })} · {sets.length || "—"}
              </span>
              <span className="text-xs">{splitLabels[splits[i]] || "—"}</span>
            </Button>
          ))}
        </div>
        {!locked && (
          <div className="space-y-2">
            <CardDescription>
              {tr("Loại buổi tập", "Workout type", "トレーニングの種類")} ·{" "}
              {format(phase.start + weekday * day, locale, { weekday: "long" })}
            </CardDescription>
            <div className="flex flex-wrap gap-1">
              {(Object.keys(splitLabels) as Split[]).map((key) => (
                <Button
                  key={key}
                  size="sm"
                  variant={key === split ? "default" : "secondary"}
                  aria-pressed={key === split}
                  onClick={() => setSplits(splits.map((s, i) => (i === weekday ? key : s)))}
                >
                  {splitLabels[key] || tr("Tự chọn", "Custom", "自由")}
                </Button>
              ))}
            </div>
          </div>
        )}
        {locked && (
          <CardDescription>
            {tr(
              "Lịch đã bắt đầu được giữ nguyên.",
              "Started schedules are locked.",
              "開始済みの予定は固定です。",
            )}
          </CardDescription>
        )}
        {split === "rest" ? (
          <EmptyArt
            text={tr(
              "Ngày nghỉ · Không có bài tập theo lịch.",
              "Rest day · No exercises scheduled.",
              "休養日です。",
            )}
          />
        ) : (
          <>
            {!rows.length ? (
              <EmptyArt
                text={
                  split === "cardio"
                    ? tr(
                        "Nhập số phút cardio hoặc thêm bài theo rep.",
                        "Enter cardio minutes or add a rep-based exercise.",
                        "有酸素運動の時間を入力するか、種目を追加してください。",
                      )
                    : tr(
                        "Chưa thiết lập bài tập cho ngày này.",
                        "No exercises for this day.",
                        "この日の種目は未設定です。",
                      )
                }
              />
            ) : (
              <div className="divide-y">
                {rows.map((row, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 py-1">
                    <span>
                      {row.name} · {row.kg} kg × {row.reps} · {row.rest ?? 0}s
                    </span>
                    {!locked && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={tr("Xóa set", "Delete set", "削除") + " " + (i + 1)}
                        onClick={() => setRows(rows.filter((_, n) => n !== i))}
                      >
                        ×
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
            {!locked && (
              <div className={actions}>
                <Button variant="secondary" onClick={() => show(true)}>
                  + {add}
                </Button>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-3">
              {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
                <Field key={k}>
                  {fields[k]}
                  <Input
                    type="number"
                    min={0}
                    max={k === "burn" ? undefined : 1440}
                    value={t[k][weekday] || ""}
                    onChange={(e) => {
                      if (e.target.validity.valid)
                        targets({
                          [k]: t[k].map((n, i) => (i === weekday ? +e.target.value : n)),
                          ...(k === "aerobic" && !t.duration[weekday]
                            ? { autoTime: flag("autoTime", true) }
                            : {}),
                          ...(k === "burn"
                            ? { autoBurn: flag("autoBurn", !e.target.value) }
                            : k === "duration"
                              ? { autoTime: flag("autoTime", !e.target.value) }
                              : {}),
                        });
                    }}
                  />
                </Field>
              ))}
            </div>
            {rows.length > 0 && (
              <CardDescription>
                {weight
                  ? tr(
                      "Ước tính kcal vận động theo cân nặng đầu giai đoạn, chưa gồm nghỉ và cardio.",
                      "Active reps only, using phase starting weight.",
                      "開始体重で推定、休憩・有酸素運動を除く。",
                    ) +
                    " " +
                    weight +
                    " kg"
                  : tr(
                      "Nhập cân nặng để ước tính kcal.",
                      "Enter weight to estimate kcal.",
                      "体重を入力してください。",
                    )}
              </CardDescription>
            )}
          </>
        )}
        <details>
          <summary className="cursor-pointer">
            {tr("Tăng tải và kỷ lục cá nhân", "Progression & PR", "増量・記録")}
          </summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Field>
              {tr("Tăng tải mỗi tuần", "Weekly increase", "週間増量")} (kg)
              <Input
                type="number"
                min={0}
                step="any"
                value={t.increase || ""}
                onChange={(e) => {
                  if (e.target.validity.valid) targets({ increase: +e.target.value });
                }}
              />
            </Field>
            <Field>
              PR · {tr("Bài tập", "Exercise", "種目")}
              <ExercisePicker
                moves={options.all}
                value={phase.exercise}
                onChange={(exercise) => patch({ exercise })}
              />
            </Field>
            <Field>
              PR kg
              <Input
                type="number"
                min={0}
                step="any"
                value={phase.record || ""}
                onChange={(e) => {
                  if (e.target.validity.valid) patch({ record: +e.target.value });
                }}
              />
            </Field>
          </div>
        </details>
      </>
    );
  }
}
