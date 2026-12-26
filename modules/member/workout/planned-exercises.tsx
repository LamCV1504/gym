import { Pencil, Dumbbell, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useClasses } from "../classes/hooks/use-classes";
import { ExerciseThumbnail, type ExerciseKey } from "../home/components/ExerciseThumbnail";
import styles from "../home/components/ExerciseProgressCard.module.css";
import type { Row } from "./model";

const thumbnails = new Map<string, ExerciseKey>([
  ["squat", "squat"], ["leg press", "legPress"], ["lunges", "lunges"],
  ["leg curl", "legCurl"], ["calf raise", "calfRaise"], ["hip thrust", "hipThrust"],
  ["plank", "plank"],
]);

export function PlannedExercises({ rows, locked, onEdit, onChange }: {
  rows: Row[];
  locked: boolean;
  onEdit: (indices: number[]) => void;
  onChange: (next: Row[]) => void;
}) {
  const { tr } = useClasses();
  const groups = new Map<string, number[]>();
  rows.forEach(({ name }, index) => {
    const key = name.trim().toLowerCase();
    const indices = groups.get(key) ?? [];
    indices.push(index);
    groups.set(key, indices);
  });

  return (
    <div className="grid gap-2">
      {Array.from(groups, ([key, indices]) => {
        const first = rows[indices[0]];
        const pose = thumbnails.get(key);
        const same = indices.every((i) =>
          rows[i].reps === first.reps && rows[i].kg === first.kg && rows[i].rest === first.rest
        );
        return (
          <div key={key} className={`${styles.card} flex items-center gap-2 rounded-xl border border-input bg-foreground/5 p-2`}>
            <button type="button" disabled={locked} onClick={() => onEdit(indices)}
              className="group grid min-h-16 min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 text-left enabled:cursor-pointer enabled:hover:text-primary-text">
              {pose ? <ExerciseThumbnail name={pose} /> : (
                <span className="grid size-12 place-items-center rounded-lg bg-background/45 text-primary-text sm:size-15">
                  <Dumbbell aria-hidden />
                </span>
              )}
              <span className="grid min-w-0 gap-1">
                <strong className="wrap-anywhere">{first.name}</strong>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {indices.length} {tr("set", indices.length === 1 ? "set" : "sets", "セット")}
                  {same && <> × {first.reps} reps · {first.kg} kg · {tr("Nghỉ", "Rest", "休憩")} {first.rest ?? 0}s</>}
                </span>
              </span>
              {!locked && <Pencil aria-hidden size={16} />}
            </button>
            {!locked && (
              <Button type="button" variant="ghost" size="icon-sm"
                aria-label={tr("Xóa bài tập", "Delete exercise", "種目を削除") + " · " + first.name}
                onClick={() => onChange(rows.filter((_, i) => !indices.includes(i)))}
              >
                <Trash2 aria-hidden />
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
