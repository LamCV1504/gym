"use client";

import { Tooltip as Primitive } from "@base-ui/react/tooltip";
import { cn } from "@/lib/utils";

export const TooltipProvider = Primitive.Provider;
export const Tooltip = Primitive.Root;
export const TooltipTrigger = Primitive.Trigger;

export function TooltipContent({ className, ...props }: Primitive.Popup.Props) {
  return (
    <Primitive.Portal>
      <Primitive.Positioner sideOffset={7} className="z-[70]">
        <Primitive.Popup data-slot="tooltip-content" {...props}
          className={cn("max-w-60 rounded-lg bg-foreground px-3 py-1.5 text-xs text-background shadow-lg", className)} />
      </Primitive.Positioner>
    </Primitive.Portal>
  );
}

export function Hint({ children, text }: { children: React.ReactElement; text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent>{text}</TooltipContent>
    </Tooltip>
  );
}
