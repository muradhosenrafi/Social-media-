"use client";

import { useEffect, useState } from "react";

const CHANGE_EVENT = "datenexa:posts-change";

export function usePosts(initialPosts = []) {
  const [posts, setPosts] = useState(initialPosts);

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

  return posts;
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
