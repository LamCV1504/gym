import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Translate } from "../classes/hooks/use-classes";
import { Field } from "./fields";
import type { Log, Row } from "./model";

type Props = {
  tr: Translate;
  log: Log;
  patch: (values: Partial<Log>) => boolean;
  add: (rows: Row[], apply: (rows: Row[]) => void) => ReactNode;
};

export function WorkoutEntryDialog({ tr, log, patch, add }: Props) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const title = tr("Thêm bài tập", "Add exercise", "種目を追加");
  const duration = tr("Thời lượng & kcal", "Time & kcal", "時間・カロリー");

  function save(values: Partial<Log>) {
    if (patch(values)) setOpen(false);
    else
      setError(
        tr("Không lưu được. Vui lòng thử lại.", "Could not save. Try again.", "保存できませんでした。"),
      );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        onClick={() => {
          setError("");
          setOpen(true);
        }}
      >
        + {title}
      </Button>
      <DialogContent className="left-1/2 top-1/2 max-h-[90dvh] w-[min(30rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 space-y-4 rounded-2xl border p-5">
        <div className="flex items-center justify-between gap-2">
          <DialogTitle className="font-semibold">
            {tr("Ghi buổi tập", "Log workout", "トレーニング記録")}
          </DialogTitle>
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
            {tr("Đóng", "Close", "閉じる")}
          </Button>
        </div>
        <Tabs defaultValue="exercise" onValueChange={() => setError("")}>
          <TabsList>
            <TabsTrigger value="exercise">{title}</TabsTrigger>
            <TabsTrigger value="duration">{duration}</TabsTrigger>
          </TabsList>
          <TabsContent value="exercise">{add(log.rows, (rows) => save({ rows }))}</TabsContent>
          <TabsContent value="duration">
            <form
              className="space-y-4 pt-3"
              onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                const minutes = Number(data.get("minutes"));
                const cardio = Number(data.get("cardio"));
                if (minutes < cardio) {
                  setError(
                    tr(
                      "Tổng thời gian phải bao gồm cả phút cardio.",
                      "Total time must include cardio minutes.",
                      "合計時間には有酸素運動を含めてください。",
                    ),
                  );
                  return;
                }
                save({
                  minutes,
                  cardio,
                  burned: data.get("burned") ? Number(data.get("burned")) : undefined,
                  estimatedBurn: log.estimatedBurn && Number(data.get("burned")) === log.burned,
                });
              }}
            >
              {(["minutes", "cardio", "burned"] as const).map((key) => (
                <Field key={key} className="text-sm">
                  {key === "minutes"
                    ? tr("Tổng phút", "Total min", "合計分")
                    : key === "burned"
                      ? "kcal"
                      : "Cardio (min)"}
                  <Input
                    name={key}
                    type="number"
                    min={0}
                    max={key === "burned" ? undefined : 1440}
                    defaultValue={log[key] || ""}
                  />
                </Field>
              ))}
              <Button type="submit" className="w-full">
                {tr("Lưu", "Save", "保存")}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
