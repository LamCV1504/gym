import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X } from "lucide-react";

export default function AiPanel({ onClose, embedded = false }: { onClose: () => void; embedded?: boolean }) {
  return (
    <div className={`${embedded ? "w-full h-72" : "fixed bottom-20 right-6 w-80 h-125"} bg-popover text-popover-foreground border border-border rounded-xl shadow-xl flex flex-col`}>

      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b">
        <span className="font-semibold">AI Coach</span>

        <Button variant="custom" type="button" onClick={onClose} aria-label="Close AI chat">
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 p-3 overflow-auto text-sm">
        <p>👋 Hi! Want a workout suggestion?</p>

        <div className="mt-3 space-y-2">
          <div className="bg-muted p-2 rounded-lg">
            Suggest workout today
          </div>

          <div className="bg-muted p-2 rounded-lg">
            Build muscle plan
          </div>
        </div>
      </div>

      {/* Input */}
      <div className="p-3 border-t">
        <Input
          placeholder="Ask AI..."
          className="w-full border rounded-lg px-3 py-2 text-sm outline-none"
        />
      </div>

    </div>
  )
}
