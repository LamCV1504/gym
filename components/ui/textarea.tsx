"use client";
import { useFieldValidation } from "./use-field-validation";
import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, rows = 2, ...props }: React.ComponentProps<"textarea">) {
  const { handlers, message } = useFieldValidation<HTMLTextAreaElement>(props)
  return (<>
    <textarea
      data-slot="textarea"
      rows={rows}
      className={cn(
        "block w-full min-w-0 rounded-lg border border-input hover:border-foreground/65 bg-transparent px-2.5 py-1.25 text-base leading-5 transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/20 dark:disabled:bg-input/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
      {...handlers}
    />
    {message}
  </>)
}

export { Textarea }
