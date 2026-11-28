"use client";

import { useEffect, useState } from "react";

export function useFriendCounts() {
  const [counts, setCounts] = useState({ incoming: 0, friends: 0 });
  useEffect(() => {
    let active = true;
    fetch("/api/friends", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!active || !data?.success) return;
        setCounts({ incoming: data.incomingRequests?.length || 0, friends: data.friends?.length || 0 });
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  return counts;
}
