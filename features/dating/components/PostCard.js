"use client";

import Link from "next/link";
import { useState } from "react";
import { CommentIcon, ShareIcon, ThumbIcon } from "@/components/ui/Icons";
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import { Avatar, Chip } from "@/shared/components/ui";
import { ACTION_LABELS, REQUEST_STATUS } from "../constants";
import { formatBanglaCurrency, formatBanglaTime, getRoleLabel, toBanglaNumber } from "../utils";
import PostComments from "./PostComments";
import RequestActions from "./RequestActions";
import StatusChip from "./StatusChip";

export default function PostCard({
  post,
  requestBusyId,
  respondBusyId,
  onSendRequest,
  onRespondRequest,
  onToggleLike,
  onAddComment,
  onShare,
}) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);

  const author = post.user || {};
  const acceptedRequests = post.acceptedRequests?.length
    ? post.acceptedRequests
    : post.acceptedRequest ? [post.acceptedRequest] : [];
  const imageUrl =
    post.media?.resourceType === "image" && post.media.secureUrl
      ? post.media.secureUrl.replace("/image/upload/", "/image/upload/f_auto,q_auto,w_1200,c_limit/")
      : "";

  const handleShareClick = async () => {
    await onShare(post);
    setCopiedNotice(true);
    window.setTimeout(() => setCopiedNotice(false), 2000);
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-ink/10 bg-surface p-4 shadow-sm transition sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar size={44} tone="soft" src={author.avatar} name={author.name} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href={author.username ? `/profile/${encodeURIComponent(author.username)}` : "#"}
                className="truncate text-sm font-bold text-ink hover:text-maroon-700"
              >
                {author.name || "সদস্য"}
              </Link>
              {author.verified && <VerifiedBadge />}
              <Chip
                tone={author.role === "partner" ? "maroonSoft" : "neutral"}
                className="px-2.5 py-0.5 text-[11px]"
              >
                {getRoleLabel(author.role)}
              </Chip>
            </div>
            <p className="mt-0.5 text-xs text-ink/55">
              {author.username ? `@${author.username} · ` : ""}
              {formatBanglaTime(post.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <StatusChip post={post} requestBusyId={requestBusyId} onSendRequest={onSendRequest} />
        </div>
      </div>

      {post.isOwner && (
        <RequestActions
          postId={post.id}
          incomingRequests={post.incomingRequests}
          respondBusyId={respondBusyId}
          onRespond={onRespondRequest}
        />
      )}

      {post.uiStatus === REQUEST_STATUS.ACCEPTED && acceptedRequests.length > 0 && (
        <p className="mt-3 rounded-xl bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700">
          {post.isOwner
            ? `${toBanglaNumber(acceptedRequests.length)}টি রিকোয়েস্ট কনফার্ম হয়েছে।`
            : `${author.name || "পোস্টদাতা"}-এর সাথে আপনার রিকোয়েস্ট কনফার্ম হয়েছে।`}
        </p>
      )}

      <div className="mt-3.5 space-y-2.5">
        {post.title && <h3 className="text-base font-bold text-ink">{post.title}</h3>}
        {post.text && (
          <div>
            <p className={`whitespace-pre-wrap text-[15px] leading-relaxed text-ink/90 ${descriptionExpanded ? "" : "line-clamp-4"}`}>{post.text}</p>
            {post.text.length > 260 && (
              <button
                type="button"
                aria-expanded={descriptionExpanded}
                onClick={() => setDescriptionExpanded((expanded) => !expanded)}
                className="mt-1 text-sm font-semibold text-ink/65 hover:text-maroon-700 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-maroon-200"
              >
                {descriptionExpanded ? "কম দেখুন" : "আরও দেখুন"}
              </button>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-semibold">
          {post.budget != null && (
            <Chip tone="maroon">পেমেন্ট: {formatBanglaCurrency(post.budget)}</Chip>
          )}
          {post.location && <Chip tone="neutral">📍 {post.location}</Chip>}
          {post.duration && <Chip tone="neutral">🕒 {post.duration}</Chip>}
        </div>
      </div>

      {imageUrl && (
        <div className="mt-3 aspect-[4/3] w-full overflow-hidden rounded-xl bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="ডেটিং পোস্টের ছবি"
            loading="lazy"
            className="h-full w-full object-contain"
          />
        </div>
      )}
      {post.media?.resourceType === "video" && post.media.secureUrl && (
        <div className="mt-3 aspect-[4/3] w-full overflow-hidden rounded-xl bg-black">
          <video src={post.media.secureUrl} controls playsInline preload="metadata" className="h-full w-full object-contain" />
        </div>
      )}

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-ink/10 pt-3">
        <button
          type="button"
          onClick={() => onToggleLike(post.id)}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
            post.likedByMe ? "bg-maroon-50 text-maroon-700" : "text-ink/70 hover:bg-muted"
          }`}
        >
          <ThumbIcon filled={post.likedByMe} className="h-4 w-4" />
          <span>{ACTION_LABELS.like}</span>
          {post.likeCount > 0 && <span>({toBanglaNumber(post.likeCount)})</span>}
        </button>

        <button
          type="button"
          onClick={() => setCommentsOpen((prev) => !prev)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-ink/70 transition hover:bg-muted"
        >
          <CommentIcon className="h-4 w-4" />
          <span>{ACTION_LABELS.comment}</span>
          {post.commentCount > 0 && <span>({toBanglaNumber(post.commentCount)})</span>}
        </button>

        <button
          type="button"
          onClick={handleShareClick}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-ink/70 transition hover:bg-muted"
        >
          <ShareIcon className="h-4 w-4" />
          <span>{copiedNotice ? ACTION_LABELS.linkCopied : ACTION_LABELS.share}</span>
          {post.shareCount > 0 && !copiedNotice && (
            <span>({toBanglaNumber(post.shareCount)})</span>
          )}
        </button>
      </div>

      {commentsOpen && (
        <PostComments postId={post.id} comments={post.comments} onAddComment={onAddComment} />
      )}
    </article>
  );
}
