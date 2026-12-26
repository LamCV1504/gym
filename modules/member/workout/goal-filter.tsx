import { ListFilter } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useClasses } from "../classes/hooks/use-classes";
import type { GoalSource, GoalStatus } from "./goal-list";

export function GoalFilter({
  statuses,
  setStatuses,
  source,
  setSource,
  labels,
}: {
  statuses: GoalStatus[];
  setStatuses: (values: GoalStatus[]) => void;
  source: GoalSource | "all";
  setSource: (value: GoalSource | "all") => void;
  labels: Record<GoalStatus, string>;
}) {
  const { tr } = useClasses();
  const title = tr("Lọc mục tiêu", "Filter goals", "目標の絞り込み");
  const count = statuses.length + Number(source !== "all");
  return (
    <Popover>
      <PopoverTrigger
        render={<Button variant={count ? "secondary" : "outline"} size="icon-sm" />}
        className="relative"
        aria-label={title}
        title={title}
      >
        <ListFilter aria-hidden />
        {!!count && (
          <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-primary text-[10px] text-primary-foreground">
            {count}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="max-h-[var(--available-height)] overflow-y-auto p-4">
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="mb-3 font-semibold">{tr("Trạng thái", "Status", "状態")}</legend>
          {(Object.keys(labels) as GoalStatus[]).map((key) => (
            <label key={key} className="flex cursor-pointer items-center gap-2 text-xs">
              <Checkbox
                className="shrink-0"
                checked={statuses.includes(key)}
                onCheckedChange={(v) =>
                  setStatuses(v ? [...statuses, key] : statuses.filter((k) => k !== key))
                }
              />
              {labels[key]}
            </label>
          ))}
        </fieldset>
        <fieldset className="mt-2">
          <legend className="mb-2 font-semibold">{tr("Huấn luyện viên", "Trainer", "トレーナー")}</legend>
          <div className="flex flex-wrap gap-1">
            {(["all", "trainer", "personal"] as const).map((key, i) => (
              <Button
                key={key}
                size="sm"
                aria-pressed={source === key}
                variant={source === key ? "secondary" : "ghost"}
                onClick={() => setSource(key)}
              >
                {
                  [
                    tr("Tất cả", "All", "すべて"),
                    tr("Có PT", "With PT", "PTあり"),
                    tr("Không có PT", "No PT", "PTなし"),
                  ][i]
                }
              </Button>
            ))}
          </div>
        </fieldset>
        <Button
          variant="ghost"
          size="sm"
          className="self-end"
          disabled={!count}
          onClick={() => {
            setSource("all");
            setStatuses([]);
          }}
        >
          {tr("Xóa bộ lọc", "Clear filters", "リセット")}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
