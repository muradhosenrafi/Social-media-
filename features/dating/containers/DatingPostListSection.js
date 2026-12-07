"use client";

import { Button } from "@/shared/components/ui";
import { EmptyState, PostCard, PostSkeleton } from "../components";
import { ACTION_LABELS, EMPTY_MESSAGES } from "../constants";

export default function DatingPostListSection({
  tab,
  posts,
  loading,
  error,
  hasMore,
  loadingMore,
  requestBusyId,
  respondBusyId,
  onLoadMore,
  onSendRequest,
  onRespondRequest,
  onToggleLike,
  onAddComment,
  onShare,
}) {
  const emptyInfo = EMPTY_MESSAGES[tab] || EMPTY_MESSAGES.home;

  if (loading) return <PostSkeleton count={3} />;

  if (error) {
    return (
      <p
        role="alert"
        className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-700"
      >
        {error}
      </p>
    );
  }

  if (posts.length === 0) {
    return <EmptyState title={emptyInfo.title} description={emptyInfo.desc} />;
  }

  return (
    <section aria-label="ডেটিং পোস্ট ফিড" className="space-y-4">
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          requestBusyId={requestBusyId}
          respondBusyId={respondBusyId}
          onSendRequest={onSendRequest}
          onRespondRequest={onRespondRequest}
          onToggleLike={onToggleLike}
          onAddComment={onAddComment}
          onShare={onShare}
        />
      ))}

      {hasMore && (
        <div className="pt-2 text-center">
          <Button variant="outlineMaroon" size="sm" disabled={loadingMore} onClick={onLoadMore}>
            {loadingMore ? ACTION_LABELS.loading : ACTION_LABELS.loadMore}
          </Button>
        </div>
      )}
    </section>
  );
}
