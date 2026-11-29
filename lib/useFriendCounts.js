"use client";

import { useEffect, useState } from "react";

export function useFriendCounts() {
  const [counts, setCounts] = useState({ incoming: 0, friends: 0, notifications: 0 });
  useEffect(() => {
    let active = true;
    const refresh = () => {
      Promise.all([
        fetch("/api/friends", { cache: "no-store" }).then((response) => response.ok ? response.json() : null),
        fetch("/api/notifications", { cache: "no-store" }).then((response) => response.ok ? response.json() : null),
      ]).then(([friends, notifications]) => {
        if (!active) return;
        setCounts({
          incoming: friends?.success ? friends.incomingRequests?.length || 0 : 0,
          friends: friends?.success ? friends.friends?.length || 0 : 0,
          notifications: notifications?.success ? notifications.unreadCount || 0 : 0,
        });
      }).catch(() => {});
    };
    refresh();
    const interval = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    window.addEventListener("dateNexa:notifications-changed", refresh);
    window.addEventListener("dateNexa:friends-changed", refresh);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("dateNexa:notifications-changed", refresh);
      window.removeEventListener("dateNexa:friends-changed", refresh);
    };
  }, []);
  return counts;
}
