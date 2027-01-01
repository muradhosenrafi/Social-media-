"use client";

import { useCallback, useEffect, useState } from "react";
import { DATING_POSTED_EVENT } from "../constants";
import { datingApi } from "../services";

export function useDatingPosts(tab, { enabled = true, onPendingCount } = {}) {
  const [posts, setPosts] = useState([]);
  const [oppositeUsers, setOppositeUsers] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const loadPage = useCallback(
    async (pageNum = 1, append = false) => {
      try {
        const data = await datingApi.fetchPosts(tab, pageNum, 10);
        setPosts((prev) => (append ? [...prev, ...(data.posts || [])] : data.posts || []));
        if (!append && pageNum === 1) {
          setOppositeUsers(data.oppositeUsers || []);
        }
        if (typeof data.pendingCount === "number") {
          onPendingCount?.(data.pendingCount);
        }
        setPage(pageNum);
        setHasMore(Boolean(data.pagination?.hasMore));
        setError("");
      } catch (err) {
        setError(err.message || "ডেটিং পোস্ট লোড করা যায়নি।");
      }
    },
    [tab, onPendingCount],
  );

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    loadPage(1, false).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [enabled, loadPage]);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    await loadPage(page + 1, true);
    setLoadingMore(false);
  };

  const publishPost = async ({ text, budget, location, duration, file }) => {
    const media = file ? await datingApi.uploadPostImage(file) : null;
    const data = await datingApi.createPost({ text, budget, location, duration, media });
    if (tab === "home") {
      setPosts((prev) => [data.post, ...prev]);
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(DATING_POSTED_EVENT));
    }
    return data.post;
  };

  const toggleLike = async (postId) => {
    const snapshot = posts;
    setPosts((current) =>
      current.map((item) =>
        item.id === postId
          ? {
              ...item,
              likedByMe: !item.likedByMe,
              likeCount: item.likedByMe
                ? Math.max(0, (item.likeCount || 0) - 1)
                : (item.likeCount || 0) + 1,
            }
          : item,
      ),
    );
    try {
      const data = await datingApi.toggleLike(postId);
      setPosts((current) =>
        current.map((item) =>
          item.id === postId
            ? { ...item, likedByMe: data.likedByMe, likeCount: data.likeCount }
            : item,
        ),
      );
    } catch {
      setPosts(snapshot);
    }
  };

  const addComment = async (postId, text) => {
    const data = await datingApi.addComment(postId, text);
    setPosts((current) =>
      current.map((item) =>
        item.id === postId
          ? {
              ...item,
              commentCount: data.commentCount,
              comments: [...(item.comments || []), data.comment],
            }
          : item,
      ),
    );
  };

  const sharePost = async (post) => {
    const shareUrl = `${window.location.origin}/dating?tab=home`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: post.user?.name || "DateNexa ডেটিং",
          text: post.text || "DateNexa ডেটিং পোস্ট দেখুন",
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      } else return;
    } catch { return; }
    try {
      const data = await datingApi.sharePost(post.id);
      setPosts((current) =>
        current.map((item) =>
          item.id === post.id ? { ...item, shareCount: data.shareCount } : item,
        ),
      );
    } catch {}
  };

  return {
    posts,
    setPosts,
    oppositeUsers,
    hasMore,
    loading,
    loadingMore,
    error,
    loadMore,
    refresh: () => loadPage(1, false),
    publishPost,
    toggleLike,
    addComment,
    sharePost,
  };
}
