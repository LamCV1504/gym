"use client";

import { Dialog as Primitive } from "@base-ui/react/dialog";
import { cn } from "@/lib/utils";

export const Dialog = Primitive.Root;
export const DialogTitle = Primitive.Title;

export function DialogContent({ className, ...props }: Primitive.Popup.Props) {
  return (
    <Primitive.Portal>
      <Primitive.Backdrop className="fixed inset-0 z-50 bg-black/60" />
      <Primitive.Popup {...props} data-slot="dialog-content"
        className={cn("fixed z-50 overflow-auto material-overlay material-dialog text-popover-foreground shadow-xl outline-none", className)} />
    </Primitive.Portal>
  );
}
