"use client";

import { useEffect } from "react";
import { useFeedStore } from "../hooks/useFeedStore";
import { PostCard } from "./PostCard";

export function FeedList() {
  const { posts, loadMore } = useFeedStore();

  useEffect(() => {
    const content = document.getElementById("dashboard-content");
    if (!content) return;
    const handleScroll = () => {
      if (content.clientHeight + content.scrollTop >= content.scrollHeight - 200) {
        loadMore();
      }
    };

    content.addEventListener("scroll", handleScroll);
    return () => content.removeEventListener("scroll", handleScroll);
  }, [loadMore]);

  return (
    <div className="space-y-4">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}
