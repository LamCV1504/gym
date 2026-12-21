import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { PostActions } from "./PostActions";

interface Post {
    post: { id: number; user: string; avatar: string; content: string; image?: string; likes: number; isLiked: boolean }
}

export function PostCard({ post }: Post) {
  return (
    <Card className="block bg-card text-card-foreground p-4 rounded-xl shadow">
      {/* header */}
      <div className="flex items-center gap-2">
        <Avatar src={post.avatar} name={post.user} />
        <div>
          <p className="font-semibold">{post.user}</p>
          <span className="text-xs text-muted-foreground">2h</span>
        </div>
      </div>

      {/* content */}
      <p className="mt-3">{post.content}</p>

      {post.image && (
        <img
          alt="" src={post.image}
          className="mt-3 rounded-lg w-full"
        />
      )}

      {/* actions */}
     <PostActions post={post} onLike={() => {}} />
    </Card>
  );
}
