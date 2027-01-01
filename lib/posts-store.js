"use client";

import { useEffect, useState } from "react";

const CHANGE_EVENT = "datenexa:posts-change";

export function usePostPages(initialPosts = [], initialCursor = null, username = "", endpoint = "/api/posts") {
  const [posts, setPosts] = useState(initialPosts);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadMore() {
    if (!cursor || loading) return;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ cursor });
      if (username) params.set("username", username);
      const response = await fetch(`${endpoint}?${params}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error();
      setPosts((current) => {
        const seen = new Set(current.map((post) => post.id));
        return [...current, ...(data.posts || []).filter((post) => !seen.has(post.id))];
      });
      setCursor(data.nextCursor || null);
    } catch {
      setError("Could not load more posts. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const onChange = (event) => {
      const change = event.detail;
      if (!change) return;
      setPosts((current) => {
        if (change.type === "create") return [change.post, ...current.filter((post) => post.id !== change.post.id)];
        if (change.type === "update") return current.map((post) => post.id === change.post.id ? change.post : post);
        if (change.type === "delete") return current.filter((post) => post.id !== change.id);
        return current;
      });
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => window.removeEventListener(CHANGE_EVENT, onChange);
  }, []);

  return { posts, cursor, loading, error, loadMore };
}

function emitChange(detail) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail }));
}

export function addPost(post) {
  emitChange({ type: "create", post });
}

export function updatePost(post) {
  emitChange({ type: "update", post });
}

export function deletePost(id) {
  emitChange({ type: "delete", id });
}
