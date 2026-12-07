"use client";

import { OppositeUsersStrip, PostComposer } from "../components";
import { COMPOSER_LABELS } from "../constants";
import { useDatingPosts, useRequestAction, useSendRequest } from "../hooks";
import DatingPostListSection from "./DatingPostListSection";

export default function DatingFeedContainer({
  tab,
  role,
  avatar,
  name,
  pendingCount,
  onPendingCount,
  onBellChanged,
  onNotice,
  onError,
  onSwitchTab,
}) {
  const {
    posts,
    setPosts,
    oppositeUsers,
    hasMore,
    loading,
    loadingMore,
    error,
    loadMore,
    publishPost,
    toggleLike,
    addComment,
    sharePost,
  } = useDatingPosts(tab, { enabled: true, onPendingCount });

  const { requestBusyId, sendRequest } = useSendRequest({
    posts,
    setPosts,
    pendingCount,
    onPendingCount,
    onNotice,
    onError,
  });

  const { respondBusyId, respondRequest } = useRequestAction({
    activeTab: tab,
    setPosts,
    onPendingCount,
    onBellChanged,
    onNotice,
    onError,
  });

  const handlePublish = async (payload) => {
    await publishPost(payload);
    if (tab !== "home") {
      onSwitchTab("home");
    }
    onNotice?.(COMPOSER_LABELS.publishedNotice);
  };

  return (
    <>
      <PostComposer avatar={avatar} name={name} onPublish={handlePublish} />

      {tab === "all" && !loading && (
        <OppositeUsersStrip role={role} users={oppositeUsers} />
      )}

      <DatingPostListSection
        tab={tab}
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
    </>
  );
}
