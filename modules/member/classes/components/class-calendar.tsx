import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-time-picker";
import { iso, parse } from "../../workout/model";
import { day } from "../schedule";
import type { Translate } from "../hooks/use-classes";

export function ClassCalendar({ date, tr, pick }: {
  date: number; tr: Translate; pick: (date: number) => void;
}) {
  return (
    <div className="flex items-center gap-2 max-sm:w-full max-sm:justify-center">
      <Button variant="outline" size="icon" aria-label={tr("Tuần trước","Previous week","前週")} onClick={() => pick(date - 7 * day)}><ChevronLeft /></Button>
      <div><DatePicker aria-label={tr("Ngày","Date","日付")} value={iso(date)} required onValueChange={value => pick(parse(value))} /></div>
      <Button variant="outline" size="icon" aria-label={tr("Tuần sau","Next week","翌週")} onClick={() => pick(date + 7 * day)}><ChevronRight /></Button>
    </div>
  );
}
