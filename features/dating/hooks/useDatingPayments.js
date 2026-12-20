"use client";

import { useCallback, useEffect, useState } from "react";
import { datingApi } from "../services";

export function useDatingPayments() {
  const [payments, setPayments] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const fetchPage = useCallback(async (pageNum, append = false) => {
    try {
      const data = await datingApi.fetchPayments(pageNum, 10);
      setPayments((prev) => (append ? [...prev, ...(data.payments || [])] : data.payments || []));
      setHasMore(Boolean(data.pagination?.hasMore));
      setPage(pageNum);
      setError("");
    } catch (err) {
      setError(err.message || "পেমেন্ট হিস্ট্রি লোড করা যায়নি।");
    }
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPage(1, false).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchPage]);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    await fetchPage(page + 1, true);
    setLoadingMore(false);
  };

  return { payments, hasMore, loading, loadingMore, error, loadMore, refresh: () => fetchPage(1, false) };
}
