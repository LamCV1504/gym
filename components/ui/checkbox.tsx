"use client";

import { Checkbox as Primitive } from "@base-ui/react/checkbox";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function Checkbox({ className, ...props }: Primitive.Root.Props) {
  return (
    <Primitive.Root {...props} data-slot="checkbox" className={cn("grid size-4 place-items-center rounded border border-input focus-visible:ring-2 focus-visible:ring-ring data-checked:bg-primary data-checked:text-primary-foreground", className)}>
      <Primitive.Indicator><Check size={14} /></Primitive.Indicator>
    </Primitive.Root>
  );
}
