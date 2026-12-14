"use client";

import { PaymentList } from "../components";
import { useDatingPayments, useDatingPosts } from "../hooks";

export default function PaymentContainer({
  role,
  currentUserId = "",
  currentUserName = "",
  balance = 0,
}) {
  const { payments, hasMore, loading, loadingMore, error, loadMore } = useDatingPayments();
  const { posts: confirmedPosts, loading: confLoading } = useDatingPosts("conf", {
    enabled: true,
  });

  return (
    <PaymentList
      role={role}
      currentUserId={currentUserId}
      currentUserName={currentUserName}
      balance={balance}
      payments={payments}
      confirmedPosts={confirmedPosts}
      loading={loading || confLoading}
      error={error}
      hasMore={hasMore}
      loadingMore={loadingMore}
      onLoadMore={loadMore}
    />
  );
}
