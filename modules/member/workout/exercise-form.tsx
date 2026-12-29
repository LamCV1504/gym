import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useClasses } from "../classes/hooks/use-classes";
import { ExercisePicker } from "./exercise-picker";
import { Field } from "./fields";
import { suggestions, splitLabels, type Split } from "./workout-splits";
import { estimate } from "./planning";
import type { Row } from "./model";

export type ExerciseOptions = { all: string[]; recent: string[]; saved: string[] };

type Progression = { increase: number; exercise: string; record: number };

export function ExerciseForm({
  modal,
  editing,
  options,
  split = "auto",
  rows,
  weight,
  progression,
  apply,
  cancel,
}: {
  modal?: boolean;
  split?: Split;
  editing?: number[];
  cancel?: () => void;
  options: ExerciseOptions;
  rows: Row[];
  weight: number;
  progression?: Progression;
  apply: (rows: Row[], progression?: Progression) => void;
}) {
  const { tr } = useClasses();
  const [plan, setPlan] = useState(progression);
  const recommended = suggestions[split];
  const [filter, setFilter] = useState(recommended.length ? "recommended" : "all");
  const lists = { ...options, all: [...new Set([...options.all, ...recommended])], recommended };
  const first = editing ? rows[editing[0]] : undefined;
  const [name, setName] = useState(first?.name ?? "");
  const exercise = name.trim();
  const selectedPR = plan?.exercise === exercise ? plan : progression;
  const record = selectedPR?.exercise === exercise ? selectedPR.record : 0;
  const [values, set] = useState({
    sets: editing?.length ?? 3, reps: first?.reps ?? 10, kg: first?.kg ?? 0,
    rest: first?.rest ?? (first ? 0 : 60), secondsPerRep: first?.secondsPerRep ?? 3,
  });
  const [changes, setChanges] = useState<Partial<Row>>({});
  const { sets, ...row } = values;
  function preview(): Row[] {
    if (!name.trim()) return rows;
    const count = Math.min(50, Math.floor(sets));
    const extra = Array.from({ length: count - (editing?.length ?? 0) },
      () => ({ ...row, name: name.trim(), done: false }));
    if (!editing) return [...rows, ...extra];
    // Preserve interleaved exercises and untouched values in mixed sets.
    return rows.flatMap((item, i) => {
      const position = editing.indexOf(i);
      if (position < 0) return [item];
      if (position >= count) return [];
      const updated = { ...item, ...changes, name: name.trim() };
      return position === editing.length - 1 ? [updated, ...extra] : [updated];
    });
  }
  const next = preview();
  const total = estimate(next, weight);
  function number(key: keyof typeof values, label: string, min: number, max?: number, step = 1) {
    return (
      <Field className="min-w-0 text-sm">
        {label}
        <Input
          type="number"
          required={min > 0}
          min={min}
          max={max}
          step={step}
          value={values[key] || ""}
          onChange={(e) => {
            const value = Number(e.target.value);
            set({ ...values, [key]: value });
            if (key !== "sets") setChanges({ ...changes, [key]: value });
          }}
        />
      </Field>
    );
  }
  return (
    <form
      className={modal?"flex h-full min-h-0 flex-col":""}
      onSubmit={(e) => {
        e.preventDefault();
        if (!exercise) return;
        // A phase has one PR. Adding another exercise without a PR must not replace it.
        const keepPR = progression?.record && progression.exercise !== exercise && !record;
        apply(next, plan && {
          increase: plan.increase,
          exercise: keepPR ? progression.exercise : exercise,
          record: keepPR ? progression.record : record,
        });
      }}
    >
      <div className={"grid grid-cols-2 content-start gap-3 pt-3 "+(modal?"min-h-0 flex-1 overflow-y-auto overscroll-contain p-1":"")}>
      <Tabs className="col-span-2 min-w-0" value={filter} onValueChange={setFilter}>
        <TabsList>
          {recommended.length > 0 && (
            <TabsTrigger value="recommended">
              {tr("Gợi ý", "Suggested", "おすすめ")} · {splitLabels[split]}
            </TabsTrigger>
          )}
          <TabsTrigger value="all">{tr("Tất cả", "All", "すべて")}</TabsTrigger>
          <TabsTrigger value="recent">
            {tr("Đã tập", "Recent", "履歴")} ({options.recent.length})
          </TabsTrigger>
          <TabsTrigger value="saved">
            {tr("Đã lưu", "Saved", "保存済み")} ({options.saved.length})
          </TabsTrigger>
        </TabsList>
      </Tabs>
      {filter === "recommended" && (
        <div className="col-span-2 flex flex-wrap gap-1">
          {recommended.map((move) => (
            <Button
              key={move}
              type="button"
              size="sm"
              variant={name === move ? "default" : "outline"}
              onClick={() => setName(move)}
            >
              {move}
            </Button>
          ))}
        </div>
      )}
      <Field className="col-span-2 min-w-0 text-sm">
        {tr("Bài tập", "Exercise", "種目")}
        <ExercisePicker
          moves={lists[filter as keyof typeof lists]}
          saved={options.saved}
          value={name}
          onChange={setName}
          required
        />
      </Field>
      {number("sets", "Sets", 1, 50)}
      {number("reps", "Reps", 1)}
      {number("kg", "kg", 0, undefined, 0.1)}
      {number("rest", tr("Nghỉ (giây)", "Rest (sec)", "休憩秒"), 0)}
      {number("secondsPerRep", tr("Giây / rep", "Seconds / rep", "秒 / 回"), 0.1, undefined, 0.1)}
      <div className="col-span-2 rounded-xl bg-muted p-3 text-sm" aria-live="polite">
        {tr("Ước tính cho tất cả các set", "Session estimate", "セッション推定")} · {total.minutes} min ·{" "}
        {weight > 0
          ? "≈ " + total.kcal + " kcal"
          : tr("Cần cân nặng để tính kcal", "Weight required for kcal", "体重を入力")}
        <p className="text-xs text-muted-foreground">
          {weight > 0 && weight + " kg · "}
          {tr(
            "Chỉ tính kcal lúc thực hiện động tác, chưa gồm nghỉ và cardio.",
            "Active reps only, excluding rest and cardio.",
            "休憩・有酸素運動を除く推定値",
          )}
        </p>
      </div>
      {plan && (
        <details className="col-span-2 min-w-0 border-t pt-3">
          <summary className="cursor-pointer">
            {tr("Tăng tải và kỷ lục cá nhân", "Progression & PR", "増量・記録")}
          </summary>
          <div className="mt-3 grid items-end gap-3 sm:grid-cols-2">
            <Field>
              {tr("Tăng tải mỗi tuần", "Weekly increase", "週間増量")} (kg)
              <Input
                type="number"
                min={0}
                step="any"
                value={plan.increase || ""}
                onChange={(e) => {
                  if (e.target.validity.valid) setPlan({ ...plan, increase: +e.target.value });
                }}
              />
            </Field>
            <Field>
              PR kg
              <Input
                type="number"
                min={0}
                step="any"
                disabled={!exercise}
                value={record || ""}
                onChange={(e) => {
                  if (e.target.validity.valid) setPlan({ ...plan, exercise, record: +e.target.value });
                }}
              />
            </Field>
          </div>
        </details>
      )}
      </div>
      <div className="flex shrink-0 justify-end gap-2 pt-3">
        {cancel && (
          <Button type="button" variant="ghost" onClick={cancel}>
            {tr("Hủy", "Cancel", "キャンセル")}
          </Button>
        )}
        <Button disabled={!name.trim()} type="submit">
          {editing ? tr("Lưu", "Save", "保存") : "+ " + tr("Thêm", "Add", "追加")}
        </Button>
      </div>
    </form>
  );
}
