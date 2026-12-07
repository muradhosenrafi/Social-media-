"use client";

import Link from "next/link";
import { Avatar, Button } from "@/shared/components/ui";
import { ACTION_LABELS } from "../constants";
import { formatBanglaTime } from "../utils";

export default function RequestActions({ postId, incomingRequests, respondBusyId, onRespond }) {
  if (!incomingRequests?.length) return null;

  return (
    <div className="mt-3 space-y-2 rounded-2xl border border-maroon-200 bg-maroon-50/70 p-3">
      {incomingRequests.map((reqItem) => {
        const busy = respondBusyId === reqItem.id;
        return (
          <div
            key={reqItem.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2 shadow-xs"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar
                size={32}
                tone="soft"
                src={reqItem.requester?.avatar}
                name={reqItem.requester?.name}
              />
              <div className="min-w-0">
                <Link
                  href={
                    reqItem.requester?.username
                      ? `/profile/${encodeURIComponent(reqItem.requester.username)}`
                      : "#"
                  }
                  className="block truncate text-xs font-bold text-ink hover:text-maroon-700"
                >
                  {reqItem.requester?.name || "সদস্য"}
                </Link>
                <span className="text-[11px] text-ink/55">
                  {formatBanglaTime(reqItem.createdAt)}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="xs"
                variant="success"
                disabled={busy}
                onClick={() => onRespond(postId, reqItem.id, "accept")}
              >
                {ACTION_LABELS.accept}
              </Button>
              <Button
                size="xs"
                variant="dangerOutline"
                disabled={busy}
                onClick={() => onRespond(postId, reqItem.id, "reject")}
              >
                {ACTION_LABELS.reject}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
