import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { day, format } from "../schedule";
import type { Translate } from "../hooks/use-classes";

export function ClassCalendar({ start, locale, tr, move }: {
  start: number; locale: string; tr: Translate; move: (offset: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <Button variant="outline" size="icon" aria-label={tr("Tuần trước","Previous week","前週")} onClick={() => move(-1)}><ChevronLeft /></Button>
      <strong className="tabular-nums">{format(start, locale, {day:"numeric",month:"short"})} – {format(start + 6 * day, locale, {day:"numeric",month:"short",year:"numeric"})}</strong>
      <Button variant="outline" size="icon" aria-label={tr("Tuần sau","Next week","翌週")} onClick={() => move(1)}><ChevronRight /></Button>
      <Button variant="ghost" onClick={() => move(0)}>{tr("Hôm nay","Today","今日")}</Button>
    </div>
  );
}
