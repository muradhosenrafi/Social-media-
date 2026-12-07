"use client";

import { useState } from "react";
import { ACTION_LABELS, REQUEST_STATUS } from "../constants";
import { datingApi } from "../services";

export function useSendRequest({ posts, setPosts, pendingCount, onPendingCount, onNotice, onError }) {
  const [requestBusyId, setRequestBusyId] = useState("");

  const sendRequest = async (postId) => {
    onError?.("");
    onNotice?.("");
    const snapshot = posts;
    const prevPending = pendingCount;

    setRequestBusyId(postId);
    setPosts((current) =>
      current.map((item) =>
        item.id === postId
          ? {
              ...item,
              uiStatus: REQUEST_STATUS.PENDING,
              myRequest: { id: item.myRequest?.id || "optimistic", status: REQUEST_STATUS.PENDING },
            }
          : item,
      ),
    );
    onPendingCount?.(prevPending + 1);

    try {
      const data = await datingApi.sendRequest(postId);
      setPosts((current) =>
        current.map((item) =>
          item.id === postId
            ? {
                ...item,
                uiStatus: REQUEST_STATUS.PENDING,
                myRequest: {
                  id: data.request?.id || item.myRequest?.id,
                  status: REQUEST_STATUS.PENDING,
                },
              }
            : item,
        ),
      );
      if (typeof data.pendingCount === "number") {
        onPendingCount?.(data.pendingCount);
      }
      onNotice?.(ACTION_LABELS.requestSent);
    } catch (err) {
      setPosts(snapshot);
      onPendingCount?.(prevPending);
      onError?.(err.message || "রিকোয়েস্ট পাঠানো যায়নি।");
    } finally {
      setRequestBusyId("");
    }
  };

  return { requestBusyId, sendRequest };
}
