"use client";

import { PaymentList } from "../components";
import { useDatingPayments, useDatingPosts } from "../hooks";
import { useCallback, useEffect, useState } from "react";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/$/, "");

export default function PaymentContainer({
  role,
  currentUserId = "",
  currentUserName = "",
  balance = 0,
}) {
  const [walletBalance, setWalletBalance] = useState(Number(balance) || 0);
  const { payments, hasMore, loading, loadingMore, error, loadMore, refresh: refreshPayments } = useDatingPayments();
  const { posts: confirmedPosts, loading: confLoading, refresh: refreshPosts } = useDatingPosts("conf", {
    enabled: true,
  });

  const refreshWallet = useCallback(async () => {
    const response = await fetch(`${API_URL}/api/wallet`, { cache: "no-store", credentials: "include" });
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.success !== false) setWalletBalance((data.wallet?.availablePaisa || 0) / 100);
  }, []);

  useEffect(() => { refreshWallet(); }, [refreshWallet]);

  const refreshAll = async () => {
    await Promise.all([refreshPayments(), refreshPosts(), refreshWallet()]);
  };

  return (
    <PaymentList
      role={role}
      currentUserId={currentUserId}
      currentUserName={currentUserName}
      balance={walletBalance}
      payments={payments}
      onRefresh={refreshAll}
      confirmedPosts={confirmedPosts}
      loading={loading || confLoading}
      error={error}
      hasMore={hasMore}
      loadingMore={loadingMore}
      onLoadMore={loadMore}
    />
  );
}
