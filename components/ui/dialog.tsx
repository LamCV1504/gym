"use client";

import { Dialog as Primitive } from "@base-ui/react/dialog";
import { Button } from "./button";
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

export function DialogHeader({ title, closeLabel, onClose }: {
  title: string;
  closeLabel: string;
  onClose: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-2">
      <DialogTitle className="min-w-0 font-semibold">{title}</DialogTitle>
      <Button variant="ghost" size="sm" onClick={onClose}>{closeLabel}</Button>
    </div>
  );
}
