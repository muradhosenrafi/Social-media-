"use client";

import { useCallback, useEffect, useState } from "react";
import { DATING_UPDATED_EVENT, NOTIFICATIONS_CHANGED_EVENT } from "../constants";
import { datingApi } from "../services";

export function useDatingNotifications() {
  const [pendingCount, setPendingCount] = useState(0);

  const emitPendingCount = useCallback((count) => {
    if (typeof count === "number") setPendingCount(count);
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent(DATING_UPDATED_EVENT, {
        detail: typeof count === "number" ? { pendingCount: count } : {},
      }),
    );
  }, []);

  const notifyBellChanged = useCallback(() => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadCount = async () => {
      try {
        const data = await datingApi.fetchPendingCount();
        if (active && typeof data.pendingCount === "number") {
          setPendingCount(data.pendingCount);
        }
      } catch {}
    };
    loadCount();

    const onUpdate = (event) => {
      if (typeof event?.detail?.pendingCount === "number") {
        setPendingCount(event.detail.pendingCount);
      } else {
        loadCount();
      }
    };

    window.addEventListener(DATING_UPDATED_EVENT, onUpdate);
    window.addEventListener("focus", loadCount);
    return () => {
      active = false;
      window.removeEventListener(DATING_UPDATED_EVENT, onUpdate);
      window.removeEventListener("focus", loadCount);
    };
  }, []);

  return { pendingCount, setPendingCount, emitPendingCount, notifyBellChanged };
}
