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

export function ExerciseForm({
  options,
  split = "auto",
  rows,
  weight,
  apply,
  cancel,
}: {
  split?: Split;
  cancel?: () => void;
  options: ExerciseOptions;
  rows: Row[];
  weight: number;
  apply: (rows: Row[]) => void;
}) {
  const { tr } = useClasses();
  const recommended = suggestions[split];
  const [filter, setFilter] = useState(recommended.length ? "recommended" : "all");
  const lists = { ...options, all: [...new Set([...options.all, ...recommended])], recommended };
  const [name, setName] = useState("");
  const [values, set] = useState({ sets: 3, reps: 10, kg: 0, rest: 60, secondsPerRep: 3 });
  const { sets, ...row } = values;
  const next = name.trim()
    ? [
        ...rows,
        ...Array.from({ length: Math.min(50, sets) }, () => ({ ...row, name: name.trim(), done: false })),
      ]
    : rows;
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
          onChange={(e) => set({ ...values, [key]: Number(e.target.value) })}
        />
      </Field>
    );
  }
  return (
    <form
      className="grid grid-cols-2 gap-3 pt-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) apply(next);
      }}
    >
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
      <div className="col-span-2 flex justify-end gap-2">
        {cancel && (
          <Button type="button" variant="ghost" onClick={cancel}>
            {tr("Hủy", "Cancel", "キャンセル")}
          </Button>
        )}
        <Button disabled={!name.trim()} type="submit">
          + {tr("Thêm", "Add", "追加")}
        </Button>
      </div>
    </form>
  );
}
