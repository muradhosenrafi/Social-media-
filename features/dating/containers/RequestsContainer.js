"use client";

import { useDatingPosts, useRequestAction, useSendRequest } from "../hooks";
import DatingPostListSection from "./DatingPostListSection";

export default function RequestsContainer({
  pendingCount,
  onPendingCount,
  onBellChanged,
  onNotice,
  onError,
}) {
  const {
    posts,
    setPosts,
    hasMore,
    loading,
    loadingMore,
    error,
    loadMore,
    toggleLike,
    addComment,
    sharePost,
  } = useDatingPosts("req", { enabled: true, onPendingCount });

  const { requestBusyId, sendRequest } = useSendRequest({
    posts,
    setPosts,
    pendingCount,
    onPendingCount,
    onNotice,
    onError,
  });

  const { respondBusyId, respondRequest } = useRequestAction({
    activeTab: "req",
    setPosts,
    onPendingCount,
    onBellChanged,
    onNotice,
    onError,
  });

  return (
    <DatingPostListSection
      tab="req"
      posts={posts}
      loading={loading}
      error={error}
      hasMore={hasMore}
      loadingMore={loadingMore}
      requestBusyId={requestBusyId}
      respondBusyId={respondBusyId}
      onLoadMore={loadMore}
      onSendRequest={sendRequest}
      onRespondRequest={respondRequest}
      onToggleLike={toggleLike}
      onAddComment={addComment}
      onShare={sharePost}
    />
  );
}
