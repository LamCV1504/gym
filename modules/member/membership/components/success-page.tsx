"use client";

import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

export default function SuccessPage() {
  const router = useRouter();

  return (
    <div className="h-screen flex flex-col items-center justify-center space-y-4">
      <p role="status">🎉 Payment Successful</p>
      <p className="text-muted-foreground">Your plan is now active</p>

      <Button onClick={() => router.push("/membership")}>
        Back to Membership
      </Button>
    </div>
  );
}
