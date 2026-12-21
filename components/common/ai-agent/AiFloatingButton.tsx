'use client'
import { Button } from "@/components/ui/button";

import { useState } from "react"
import { Sparkles } from "lucide-react"
import AiPanel from "./AiPanel"

export function AiFloatingButton() {
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* Button */}
      <Button variant="custom"
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg hover:scale-105 transition"
      >
        <Sparkles />
      </Button>

      {/* Panel */}
      {open && <AiPanel onClose={() => setOpen(false)} />}
    </>
  )
}
