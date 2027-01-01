"use client";

import PostCard from "@/components/feed/PostCard";
import EmptyState from "@/components/profile/EmptyState";
import { usePostPages } from "@/lib/posts-store";
import LoadMorePosts from "@/components/feed/LoadMorePosts";

export default function ProfilePosts({ username, initialPosts = [], initialCursor = null }) {
  const page = usePostPages(initialPosts, initialCursor, username);
  const posts = page.posts.filter((post) => post.user.username === username);
  return (
    <section aria-label="Posts" className="space-y-6">
      {posts.length ? posts.map((post) => <PostCard key={post.id} post={post} />) : <EmptyState messageKey="profile.noPosts" />}
      <LoadMorePosts page={page} />
    </section>
  );
}
