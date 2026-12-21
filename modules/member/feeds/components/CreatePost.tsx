import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export function CreatePost() {
  return (
    <Card className="block bg-card text-card-foreground p-4 rounded-xl shadow">
      <div className="flex gap-2">
        <Avatar src="/avatar1.jpg" name="Me" />
        <Input
          className="flex-1 bg-muted rounded-full px-4"
          placeholder="Bạn đang nghĩ gì?"
        />
      </div>

      <div className="flex justify-between mt-3">
        <Button variant="custom">📷 Image</Button>
        <Button variant="custom">🎥 Video</Button>
        <Button variant="custom">😊 Feeling</Button>
      </div>
    </Card>
  );
}
