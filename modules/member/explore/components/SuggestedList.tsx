import { Button } from "@/components/ui/button";
import Image from "next/image";
import { getThumbnail } from "@/lib/utils";
import { exercises } from "../data/mockData";
import type { Exercise } from "../type";

type SuggestedListProps = {
  current: Exercise;
  onSelect: (item: Exercise) => void;
};

export function SuggestedList({ current, onSelect }: SuggestedListProps) {
  const suggested = exercises.filter(
    (e) =>
      e.id !== current.id &&
      e.muscles.some((m) => current.muscles.includes(m))
  );

  return (
    <div>
      <h3 className="font-semibold mb-2">Suggested</h3>
      {suggested.map((e) => (
        <Button variant="custom"
          key={e.id}
          className="block w-full text-left mb-3 cursor-pointer"
          onClick={() => onSelect(e)}
        >
          <Image
            src={getThumbnail(e.youtubeId)}
            alt={e.name}
            width={400}
            height={225}
            unoptimized
            className="w-full rounded-lg"
          />
          <span className="text-sm font-medium mt-1">{e.name}</span>
        </Button>
      ))}
    </div>
  );
}
