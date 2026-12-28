import { Button } from "@/components/ui/button";
import { getThumbnail } from "@/lib/utils";
import Image from "next/image";
import type { Exercise } from "../type";

type ExerciseCardProps = {
  item: Exercise;
  onClick: (item: Exercise) => void;
};

export function ExerciseCard({ item, onClick }: ExerciseCardProps) {
  return (
    <Button variant="custom" onClick={() => onClick(item)}
      className="relative flex aspect-video w-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-xl bg-muted text-left">
      <Image src={item.youtubeId ? getThumbnail(item.youtubeId) : "/gym1.jpg"}
        alt="" fill unoptimized className="object-cover" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent hover:bg-black/10" />
      <span className="absolute inset-x-3 bottom-3 whitespace-normal text-white">
        <span className="block text-sm font-semibold">{item.name}</span>
        {item.vi && <span className="block text-xs text-white/90">{item.vi}</span>}
      </span>
    </Button>
  );
}
