"use client";

import PostCard from "./PostCard";
import LoadMorePosts from "./LoadMorePosts";
import { usePostPages } from "@/lib/posts-store";

export default function SavedPosts({ initialPosts, initialCursor }) {
  const page = usePostPages(initialPosts, initialCursor, "", "/api/posts/saved");
  return <section className="mx-auto max-w-2xl space-y-5 px-4 py-6">
    <h1 className="text-2xl font-bold text-ink">Saved posts</h1>
    {!page.posts.length && <p className="rounded-xl bg-muted p-4 text-sm text-ink/60">No saved posts yet.</p>}
    {page.posts.map((post) => <PostCard key={post.id} post={post} />)}
    <LoadMorePosts page={page} />
  </section>;
}
