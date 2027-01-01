"use client";

import { Fragment } from "react";
import PostCard from "@/components/feed/PostCard";
import AdSlot from "@/components/ads/AdSlot";
import { usePostPages } from "@/lib/posts-store";
import LoadMorePosts from "@/components/feed/LoadMorePosts";

export default function FeedPosts({ initialPosts = [], initialCursor = null }) {
  const page = usePostPages(initialPosts, initialCursor);
  const { posts } = page;
  return (
    <section aria-label="Posts" className="space-y-5">
      {posts.length ? posts.map((post, index) => <Fragment key={post.id}><PostCard post={post} />{index >= 1 && (index - 1) % 5 === 0 && <AdSlot placement="feed" />}</Fragment>) : <p className="rounded-2xl border border-ink/10 bg-surface p-5 text-sm text-ink/60">No public posts yet.</p>}
      {posts.length < 2 && <AdSlot placement="feed" />}
      {posts.length < 2 && <AdSlot placement="feed" />}
      <LoadMorePosts page={page} />
    </section>
  );
}
