"use client";

import { useCallback, useState } from "react";
import { BookmarkIcon, CommentIcon, ShareIcon, ThumbIcon } from "@/components/ui/Icons";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import CommentPanel from "./CommentPanel";
import SharePostDialog from "./SharePostDialog";
import { postSocialApi } from "./postSocialApi";

const reactions = [
  { id: "like", emoji: "👍", label: "Like" }, { id: "love", emoji: "❤️", label: "Love" },
  { id: "care", emoji: "🥰", label: "Care" }, { id: "haha", emoji: "😂", label: "Haha" },
  { id: "wow", emoji: "😮", label: "Wow" }, { id: "sad", emoji: "😢", label: "Sad" },
  { id: "angry", emoji: "😡", label: "Angry" },
];

export default function PostActions({ post }) {
  const { t } = useLanguage();
  const [engagement, setEngagement] = useState(post.engagement || { reactions: {}, reaction: null, saved: false, commentCount: 0, shareCount: 0 });
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const closeShare = useCallback(() => setShareOpen(false), []);
  const selected = reactions.find((item) => item.id === engagement.reaction);
  const reactionCount = Object.values(engagement.reactions || {}).reduce((sum, value) => sum + value, 0);

  const update = async (changes) => {
    if (busy) return;
    setBusy(true); setError(""); setNotice(""); setPickerOpen(false);
    try {
      const data = await postSocialApi(`/api/posts/${post.id}/interaction`, { method: "PATCH", body: JSON.stringify(changes) });
      setEngagement(data.engagement);
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };
  const chooseReaction = (id) => update({ reaction: engagement.reaction === id ? null : id });
  const addedComment = useCallback(() => setEngagement((current) => ({ ...current, commentCount: (current.commentCount || 0) + 1 })), []);
  const button = "flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold transition hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-maroon-700 disabled:opacity-50";

  return <>
    {(reactionCount > 0 || engagement.commentCount > 0 || engagement.shareCount > 0) && <div className="flex flex-wrap items-center gap-3 px-1 pb-2 text-xs text-ink/60">
      {reactionCount > 0 && <span>{reactions.filter((item) => engagement.reactions?.[item.id]).map((item) => item.emoji).join("")} {reactionCount}</span>}
      {engagement.commentCount > 0 && <button type="button" onClick={() => setCommentsOpen((open) => !open)} className="hover:underline">{engagement.commentCount} comments</button>}
      {engagement.shareCount > 0 && <span>{engagement.shareCount} shares</span>}
    </div>}
    <div className="flex items-center rounded-full bg-muted px-1 py-1 text-ink">
      <div className="group relative flex flex-1 items-center">
        <div className={`absolute bottom-full left-0 z-20 mb-1 flex items-center gap-1 rounded-full border border-ink/10 bg-surface p-1.5 shadow-xl ${pickerOpen ? "flex" : "hidden group-hover:flex group-focus-within:flex"}`}>
          {reactions.map((item) => <button key={item.id} type="button" title={item.label} aria-label={item.label} disabled={busy} onClick={() => chooseReaction(item.id)} className="rounded-full p-1 text-xl transition hover:scale-125">{item.emoji}</button>)}
        </div>
        <button type="button" disabled={busy} aria-pressed={Boolean(selected)} onClick={() => chooseReaction("like")} className={`${button} ${selected ? "text-maroon-700" : ""}`}>
          {selected ? <span className="text-lg">{selected.emoji}</span> : <ThumbIcon className="h-5 w-5" />}
          <span className="hidden sm:inline">{selected?.label || t("post.like")}</span>
        </button>
        <button type="button" aria-label="Choose reaction" aria-expanded={pickerOpen} onClick={() => setPickerOpen((open) => !open)} className="rounded p-1 text-xs text-ink/60">▾</button>
      </div>
      <button type="button" aria-expanded={commentsOpen} onClick={() => setCommentsOpen((open) => !open)} className={button}>
        <CommentIcon className="h-5 w-5" /><span className="hidden sm:inline">{t("post.comment")}</span>
      </button>
      <button type="button" disabled={post.visibility === "private"} title={post.visibility === "private" ? "Private posts cannot be shared" : undefined} onClick={() => { setNotice(""); setShareOpen(true); }} className={button}>
        <ShareIcon className="h-5 w-5" /><span className="hidden sm:inline">{t("post.share")}</span>
      </button>
      <button type="button" disabled={busy} aria-label={t("post.save")} aria-pressed={engagement.saved} onClick={() => update({ saved: !engagement.saved })} className={button}>
        <BookmarkIcon filled={engagement.saved} className={`h-5 w-5 ${engagement.saved ? "text-maroon-700" : ""}`} />
        <span className="hidden sm:inline">{engagement.saved ? "Saved" : t("post.save")}</span>
      </button>
    </div>
    {error && <p role="alert" className="mt-2 text-xs text-red-600">{error}</p>}
    {notice && <p role="status" className="mt-2 text-xs text-ink/60">{notice}</p>}
    {commentsOpen && <CommentPanel postId={post.id} onAdded={addedComment} />}
    {shareOpen && <SharePostDialog post={post} onClose={closeShare} onShared={(next, count) => {
      setEngagement(next); setNotice(count ? "Post sent to your friends." : "This post was already shared with those friends.");
    }} />}
  </>;
}
