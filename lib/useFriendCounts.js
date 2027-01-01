"use client";

import { useSyncExternalStore } from "react";

const empty = { incoming: 0, friends: 0, notifications: 0 };
let snapshot = empty;
let timer;
let pending = false;
const listeners = new Set();

async function refresh() {
  if (pending || document.visibilityState !== "visible") return;
  pending = true;
  try {
    const response = await fetch("/api/friends/counts", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok || !data.success) return;
    const next = { incoming: data.incoming || 0, friends: data.friends || 0, notifications: data.notifications || 0 };
    if (Object.keys(next).some((key) => next[key] !== snapshot[key])) {
      snapshot = next;
      listeners.forEach((listener) => listener());
    }
  } catch {
    // Keep the last successful counts until the next refresh.
  } finally {
    pending = false;
  }
}

function subscribe(listener) {
  listeners.add(listener);
  if (listeners.size === 1) {
    refresh();
    timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("dateNexa:notifications-changed", refresh);
    window.addEventListener("dateNexa:friends-changed", refresh);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("dateNexa:notifications-changed", refresh);
      window.removeEventListener("dateNexa:friends-changed", refresh);
    }
  };
}

export function useFriendCounts() {
  return useSyncExternalStore(subscribe, () => snapshot, () => empty);
}
