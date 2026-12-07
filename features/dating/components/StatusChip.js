"use client";

import { Button, Chip } from "@/shared/components/ui";
import { ACTION_LABELS, REQUEST_STATUS } from "../constants";
import { toBanglaNumber } from "../utils";

export default function StatusChip({ post, requestBusyId, onSendRequest }) {
  if (post.uiStatus === REQUEST_STATUS.ACCEPTED) {
    return <Chip tone="success">{ACTION_LABELS.confirmed}</Chip>;
  }

  if (!post.isOwner && post.canRequest && post.uiStatus === REQUEST_STATUS.PENDING) {
    return (
      <Chip tone="warning" className="cursor-not-allowed px-4 py-1.5">
        {ACTION_LABELS.pending}
      </Chip>
    );
  }

  if (!post.isOwner && post.canRequest && post.uiStatus === REQUEST_STATUS.NONE) {
    return (
      <Button
        size="xs"
        variant="primary"
        disabled={requestBusyId === post.id}
        onClick={() => onSendRequest(post.id)}
      >
        {ACTION_LABELS.request}
      </Button>
    );
  }

  if (
    post.isOwner &&
    post.uiStatus === REQUEST_STATUS.INCOMING &&
    post.incomingRequests?.length > 0
  ) {
    return (
      <Chip tone="maroon" className="px-3.5 py-1.5">
        {toBanglaNumber(post.incomingRequests.length)}টি রিকোয়েস্ট
      </Chip>
    );
  }

  return null;
}
