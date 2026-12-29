"use client";

import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-time-picker";
import { Input } from "@/components/ui/input";
import { useClasses } from "../classes/hooks/use-classes";
import { Field } from "./fields";
import { parse, type Body } from "./model";

export type MeasurementSave = (time: number, body: Body) => Promise<boolean>;

export function MeasurementForm({ min, max, date = max, values, save, onSaved, reviewFormId }: {
  min: string;
  max: string;
  date?: string;
  values?: Partial<Body>;
  save: MeasurementSave;
  reviewFormId?: string;
  onSaved?: () => void;
}) {
  const { tr } = useClasses();
  const fields = [
    ["weight", tr("Cân nặng", "Weight", "体重") + " kg"],
    ["fat", tr("Mỡ", "Fat", "体脂肪") + " %"],
    ["muscle", tr("Cơ", "Muscle", "筋肉") + " kg"],
    ["waist", tr("Vòng eo", "Waist", "腹囲") + " cm"],
  ] as const;

  return <form id={reviewFormId} className={reviewFormId ? "grid grid-cols-1 gap-3" : "grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-3"} onSubmit={async event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const day = String(data.get("date"));
    if (day < min || day > max) return;
    const saved = await save(parse(day), {
      weight: Number(data.get("weight")), fat: Number(data.get("fat")),
      muscle: Number(data.get("muscle")), waist: Number(data.get("waist")) || undefined,
    });
    if (saved) onSaved?.();
  }}>
    <Field className="text-sm">{tr("Ngày đo", "Measurement date", "測定日")}
      <DatePicker name="date" min={min} max={max} defaultValue={date} required />
    </Field>
    {fields.map(([key, label]) => <Field key={key} className="text-sm">{label}
      <Input name={key} type="number" min={key === "fat" || key === "waist" ? 0 : 0.1}
        max={key === "fat" ? 100 : undefined} required={key !== "waist"} step="any"
        defaultValue={values?.[key]} />
    </Field>)}
    {!reviewFormId && <Button type="submit">{tr("Lưu", "Save", "保存")}</Button>}
  </form>;
}
