"use client";

import PostCard from "@/components/feed/PostCard";
import { usePosts } from "@/lib/posts-store";

export default function FeedPosts({ initialPosts = [] }) {
  const posts = usePosts(initialPosts);
  return (
    <section aria-label="Posts" className="space-y-5">
      {posts.length
        ? posts.map((post) => <PostCard key={post.id} post={post} />)
        : <p className="rounded-2xl border border-ink/10 bg-surface p-5 text-sm text-ink/60">No public posts yet.</p>}
    </section>
  );
}
