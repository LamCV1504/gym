import { Button } from "@/components/ui/button";
import Image from "next/image";
import { getThumbnail } from "@/lib/utils";
import { exercises } from "../data/mockData";
import type { Exercise } from "../type";

type SuggestedListProps = {
  title: string;
  current: Exercise;
  onSelect: (item: Exercise) => void;
};

export function SuggestedList({ current, onSelect, title }: SuggestedListProps) {
  const suggested = exercises.filter(
    (e) =>
      e.youtubeId && e.id !== current.id &&
      e.muscles.some((m) => current.muscles.includes(m))
  ).slice(0, 6);

  if (!suggested.length) return null;
  return (
    <aside className="min-w-0 space-y-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {suggested.map((e) => (
        <Button variant="custom"
          key={e.id}
          className="flex w-full items-start gap-3 rounded-xl p-1 text-left hover:bg-accent"
          onClick={() => onSelect(e)}
        >
          <Image
            src={getThumbnail(e.youtubeId)}
            alt={e.name}
            width={400}
            height={225}
            unoptimized
            className="aspect-video w-2/5 shrink-0 rounded-lg object-cover"
          />
          <span className="min-w-0">
            <span className="block text-sm font-medium">{e.name}</span>
            {e.vi && <span className="mt-1 block text-xs text-muted-foreground">{e.vi}</span>}
          </span>
        </Button>
      ))}
    </aside>
  );
}
