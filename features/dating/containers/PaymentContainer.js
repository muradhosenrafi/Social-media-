"use client";

import { PaymentList } from "../components";
import { useDatingPayments } from "../hooks";

export default function PaymentContainer({ role }) {
  const { payments, hasMore, loading, loadingMore, error, loadMore } = useDatingPayments();

  return (
    <PaymentList
      role={role}
      payments={payments}
      loading={loading}
      error={error}
      hasMore={hasMore}
      loadingMore={loadingMore}
      onLoadMore={loadMore}
    />
  );
}
