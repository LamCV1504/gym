"use client";

import { Avatar as Primitive } from "@base-ui/react/avatar";
import { cn } from "@/lib/utils";

export function Avatar({ src, name, className }: { src?: string; name: string; className?: string }) {
  return (
    <Primitive.Root data-slot="avatar" className={cn("inline-grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-muted-foreground", className)}>
      <Primitive.Image src={src} alt="" className="size-full object-cover" />
      <Primitive.Fallback>{name.trim().slice(0, 2).toUpperCase()}</Primitive.Fallback>
    </Primitive.Root>
  );
}
