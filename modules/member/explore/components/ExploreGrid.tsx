import type { Exercise } from "../type";
import { ExerciseCard } from "./ExcersiceCard";

type ExploreGridProps = {
  data: Exercise[];
  onSelect: (item: Exercise) => void;
};

export function ExploreGrid({ data, onSelect }: ExploreGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
      {data.map((item) => (
        <ExerciseCard key={item.id} item={item} onClick={onSelect} />
      ))}
    </div>
  );
}
