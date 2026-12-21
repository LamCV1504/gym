import { Button } from "@/components/ui/button";
import { Heart, MessageCircle, Send } from "lucide-react";

type PostActionsProps = {
  post: {
    id: number;
    likes: number;
    isLiked: boolean;
  };
  onLike: (postId: number) => void;
};

export function PostActions({ post, onLike }: PostActionsProps) {
  return (
    <div className="flex justify-between items-center mt-3 pt-2 border-t">
      
      {/* LEFT */}
      <div className="flex gap-6">
        
        {/* LIKE */}
        <Button variant="custom"
          onClick={() => onLike(post.id)}
          className="flex items-center gap-2 text-foreground hover:text-muted-foreground transition-transform active:scale-125"
        >
          <Heart
            className={`w-5 h-5 ${
              post.isLiked ? "fill-current" : ""
            }`}
          />
          <span className="text-sm">{post.likes}</span>
        </Button>

        {/* COMMENT */}
        <Button variant="custom" className="flex items-center gap-2 text-foreground hover:text-muted-foreground transition">
          <MessageCircle className="w-5 h-5" />
          <span className="text-sm">Comment</span>
        </Button>
      </div>

      {/* SHARE */}
      <Button variant="custom" className="flex items-center gap-2 text-foreground hover:text-muted-foreground transition">
        <Send className="w-5 h-5" />
        <span className="text-sm">Share</span>
      </Button>

    </div>
  );
}
