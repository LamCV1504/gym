import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
export function FeedHeader() {
  return (
    <Card className="block bg-card text-card-foreground p-4 rounded-xl shadow">
      <div className="flex gap-3 items-center">
        <Avatar src="/avatar1.jpg" name="Me" />

        <Button variant="custom" className="flex-1 text-left bg-muted px-4 py-2 rounded-full text-muted-foreground">
          What&apos;s on your mind?
        </Button>
      </div>

      <div className="flex justify-between mt-3 text-sm">
        <Button variant="custom" className="flex-1">📹 Live</Button>
        <Button variant="custom" className="flex-1">🖼 Photo</Button>
        <Button variant="custom" className="flex-1">😊 Feeling</Button>
      </div>
    </Card>
  );
}
