"use client";

import Link from "next/link";
import { useState } from "react";
import Avatar from "@/components/ui/Avatar";
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import PostActions from "./PostActions";
import { deletePost, updatePost } from "@/lib/posts-store";

export default function PostCard({ post }) {
  const { lang, t } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [text, setText] = useState(post.text || "");
  const [visibility, setVisibility] = useState(post.visibility || "public");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/posts/${encodeURIComponent(post.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim(), visibility }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || "Could not update post.");
      updatePost(data.post);
      setEditing(false);
    } catch (saveError) {
      setError(saveError.message || "Could not update post.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/posts/${encodeURIComponent(post.id)}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || "Could not delete post.");
      deletePost(post.id);
    } catch (deleteError) {
      setError(deleteError.message || "Could not delete post.");
    } finally {
      setBusy(false);
    }
  };

  const timeLabel = post.timeAgo?.[lang] || (post.createdAt ? new Date(post.createdAt).toLocaleString(lang === "bn" ? "bn-BD" : undefined) : "");
  const imageUrl = post.media?.resourceType === "image"
    ? post.media.secureUrl.replace("/image/upload/", "/image/upload/f_auto,q_auto,w_1200,c_limit/")
    : "";

  return (
    <article className="overflow-hidden rounded-2xl border border-ink/10 bg-surface shadow-sm">
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="flex min-w-0 items-start gap-3">
          <Avatar size={48} tone="soft" src={post.user.avatar} name={post.user.name} />
          <div className="min-w-0">
          <Link
            href={`/profile/${encodeURIComponent(post.user.username)}`}
            className="flex items-center gap-1.5 text-sm font-semibold hover:text-maroon-700"
          >
            {post.user.name}
            {post.user.verified && <VerifiedBadge />}
          </Link>
            <p className="text-xs text-ink/55">@{post.user.username} · {timeLabel}</p>
            {post.isOwner && <p className="mt-1 text-xs font-semibold text-maroon-700">{post.visibility === "private" ? `🔒 ${t("composer.private")}` : `🌐 ${t("composer.public")}`}</p>}
          </div>
        </div>
        {post.isOwner && (
          <div className="flex shrink-0 gap-1">
            <button type="button" disabled={busy} onClick={() => { setText(post.text || ""); setVisibility(post.visibility || "public"); setEditing((value) => !value); setError(""); }} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-maroon-700 hover:bg-maroon-50 disabled:opacity-50">{editing ? "Close" : "Edit"}</button>
            <button type="button" disabled={busy} onClick={remove} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">Delete</button>
          </div>
        )}
      </div>

      {editing ? (
        <form onSubmit={save} className="space-y-3 px-4 pb-4">
          <textarea value={text} onChange={(event) => setText(event.target.value)} maxLength={2000} rows={4} className="w-full resize-y rounded-xl border border-ink/15 bg-muted p-3 text-sm outline-none focus:ring-2 focus:ring-maroon-200" aria-label="Edit post text" />
          <label className="flex items-center justify-between gap-3 text-sm font-semibold">
            Who can see this?
            <select value={visibility} onChange={(event) => setVisibility(event.target.value)} className="rounded-lg border border-ink/15 bg-surface px-3 py-2">
              <option value="public">{t("composer.public")}</option>
              <option value="private">{t("composer.private")}</option>
            </select>
          </label>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(false)} className="rounded-lg bg-muted px-3 py-2 text-sm font-semibold">Cancel</button>
            <button type="submit" disabled={busy} className="rounded-lg bg-maroon-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Saving…" : "Save"}</button>
          </div>
        </form>
      ) : (
        <>
          {post.text && (
            <div className="px-4 pb-4">
              <p className={`whitespace-pre-wrap text-[15px] leading-relaxed ${expanded ? "" : "line-clamp-4"}`}>{post.text}</p>
              {post.text.length > 260 && (
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setExpanded((value) => !value)}
                  className="mt-1 text-sm font-semibold text-ink/65 hover:text-maroon-700 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-maroon-200"
                >
                  {expanded ? (lang === "bn" ? "কম দেখুন" : "See less") : (lang === "bn" ? "আরও দেখুন" : "See more")}
                </button>
              )}
            </div>
          )}
          {post.collaborator && <p className="px-4 pb-3 text-sm text-ink/65">With {post.collaborator}</p>}
        </>
      )}

      {post.media?.resourceType === "image" && (
        <div className="aspect-[4/3] w-full overflow-hidden bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl} alt="Post media" loading="lazy" className="h-full w-full object-contain" />
        </div>
      )}
      {post.media?.resourceType === "video" && (
        <div className="aspect-[4/3] w-full overflow-hidden bg-black">
          <video src={post.media.secureUrl} controls playsInline preload="metadata" className="h-full w-full object-contain" />
        </div>
      )}

      {error && !editing && <p role="alert" className="px-4 pb-3 text-sm text-red-600">{error}</p>}
      {!editing && (
        <div className="border-t border-ink/10 px-4 py-2">
          <PostActions post={post} />
        </div>
      )}
    </article>
  );
}
