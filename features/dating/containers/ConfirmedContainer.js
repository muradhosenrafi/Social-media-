"use client";

import { useDatingPosts } from "../hooks";
import DatingPostListSection from "./DatingPostListSection";

export default function ConfirmedContainer({ onPendingCount }) {
  const {
    posts,
    hasMore,
    loading,
    loadingMore,
    error,
    loadMore,
    toggleLike,
    addComment,
    sharePost,
  } = useDatingPosts("conf", { enabled: true, onPendingCount });

  return (
    <DatingPostListSection
      tab="conf"
      posts={posts}
      loading={loading}
      error={error}
      hasMore={hasMore}
      loadingMore={loadingMore}
      requestBusyId=""
      respondBusyId=""
      onLoadMore={loadMore}
      onSendRequest={() => {}}
      onRespondRequest={() => {}}
      onToggleLike={toggleLike}
      onAddComment={addComment}
      onShare={sharePost}
    />
  );
}
