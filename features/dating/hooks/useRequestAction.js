"use client";

import { useState } from "react";
import { ACTION_LABELS, REQUEST_STATUS } from "../constants";
import { datingApi } from "../services";

export function useRequestAction({
  activeTab,
  setPosts,
  onPendingCount,
  onBellChanged,
  onNotice,
  onError,
}) {
  const [respondBusyId, setRespondBusyId] = useState("");

  const respondRequest = async (postId, requestId, action) => {
    onError?.("");
    onNotice?.("");
    setRespondBusyId(requestId);
    try {
      const data = await datingApi.respondToRequest(requestId, action);
      setPosts((current) => {
        const updated = current.map((post) => {
          if (post.id !== postId) return post;
          const remainingIncoming = (post.incomingRequests || []).filter(
            (item) => item.id !== requestId,
          );
          if (action === "accept") {
            const matchedReq = (post.incomingRequests || []).find((item) => item.id === requestId);
            return {
              ...post,
              uiStatus: REQUEST_STATUS.ACCEPTED,
              incomingRequests: remainingIncoming,
              acceptedRequest: matchedReq
                ? { ...matchedReq, status: REQUEST_STATUS.ACCEPTED }
                : post.acceptedRequest,
            };
          }
          return {
            ...post,
            incomingRequests: remainingIncoming,
            uiStatus:
              remainingIncoming.length > 0 ? REQUEST_STATUS.INCOMING : REQUEST_STATUS.NONE,
          };
        });
        if (activeTab === "req") {
          return updated.filter(
            (post) =>
              post.incomingRequests?.length > 0 || post.uiStatus === REQUEST_STATUS.PENDING,
          );
        }
        return updated;
      });

      if (typeof data.pendingCount === "number") {
        onPendingCount?.(data.pendingCount);
      }
      onBellChanged?.();
      onNotice?.(
        action === "accept" ? ACTION_LABELS.requestAccepted : ACTION_LABELS.requestRejected,
      );
    } catch (err) {
      onError?.(err.message || "রিকোয়েস্ট আপডেট করা যায়নি।");
    } finally {
      setRespondBusyId("");
    }
  };

  return { respondBusyId, respondRequest };
}
