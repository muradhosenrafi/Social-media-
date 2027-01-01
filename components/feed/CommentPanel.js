"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import { postSocialApi } from "./postSocialApi";

function CommentForm({ onSubmit, placeholder = "Write a comment…", onCancel }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true); setError("");
    try { await onSubmit(text.trim()); setText(""); }
    catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };
  return <form onSubmit={submit} className="space-y-1">
    <div className="flex items-center gap-2 rounded-2xl border border-ink/10 bg-muted px-3 py-2">
      <input value={text} onChange={(event) => setText(event.target.value)} maxLength={1000}
        aria-label={placeholder} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none" />
      <button type="submit" disabled={!text.trim() || busy} className="text-xs font-bold text-maroon-700 disabled:opacity-40">{busy ? "Sending…" : "Send"}</button>
    </div>
    {onCancel && <button type="button" onClick={onCancel} className="text-xs text-ink/60">Cancel</button>}
    {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
  </form>;
}

function CommentBubble({ comment, onReply }) {
  return <div className="flex items-start gap-2">
    <Link href={`/profile/${encodeURIComponent(comment.author.username)}`} className="shrink-0">
      <Avatar size={32} tone="soft" src={comment.author.avatar} name={comment.author.name} />
    </Link>
    <div className="min-w-0">
      <div className="rounded-2xl bg-muted px-3 py-2">
        <Link href={`/profile/${encodeURIComponent(comment.author.username)}`} className="text-xs font-bold text-ink hover:underline">{comment.author.name}</Link>
        <p className="whitespace-pre-wrap break-words text-sm text-ink">{comment.text}</p>
      </div>
      <div className="mt-1 flex gap-3 px-2 text-[11px] text-ink/55">
        <button type="button" onClick={() => onReply(comment)} className="font-bold hover:underline">Reply</button>
        <time dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleDateString()}</time>
      </div>
    </div>
  </div>;
}

function CommentThread({ postId, comment, onAdded }) {
  const [replies, setReplies] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [opened, setOpened] = useState(false);
  const [loading, setLoading] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [count, setCount] = useState(comment.replyCount || 0);
  const [error, setError] = useState("");

  const loadReplies = async (next = null) => {
    if (loading) return;
    setLoading(true); setError("");
    try {
      const params = new URLSearchParams({ parent: comment.id });
      if (next) params.set("cursor", next);
      const data = await postSocialApi(`/api/posts/${postId}/comments?${params}`);
      setReplies((current) => next ? [...current, ...data.comments] : data.comments);
      setCursor(data.nextCursor); setOpened(true);
    } catch (reason) { setError(reason.message); }
    finally { setLoading(false); }
  };
  const addReply = async (text) => {
    const data = await postSocialApi(`/api/posts/${postId}/comments`, {
      method: "POST", body: JSON.stringify({ text, parentId: comment.id, replyToId: replyTo.id }),
    });
    setCount((value) => value + 1); onAdded();
    setReplyTo(null);
    if (opened && !cursor) setReplies((current) => [...current, data.comment]);
    else await loadReplies();
  };
  return <div className="space-y-2">
    <CommentBubble comment={comment} onReply={setReplyTo} />
    <div className="ml-10 space-y-2">
      {!opened && count > 0 && <button type="button" onClick={() => loadReplies()} disabled={loading} className="text-xs font-bold text-maroon-700">View {count} {count === 1 ? "reply" : "replies"}</button>}
      {opened && replies.map((reply) => <CommentBubble key={reply.id} comment={reply} onReply={setReplyTo} />)}
      {opened && cursor && <button type="button" disabled={loading} onClick={() => loadReplies(cursor)} className="text-xs font-bold text-maroon-700">More replies</button>}
      {replyTo && <CommentForm placeholder={`Reply to ${replyTo.author.name}…`} onSubmit={addReply} onCancel={() => setReplyTo(null)} />}
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </div>
  </div>;
}

export default function CommentPanel({ postId, onAdded }) {
  const [comments, setComments] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const request = useRef(0);
  const load = async (next = null) => {
    const token = ++request.current;
    setLoading(true); setError("");
    try {
      const params = next ? `?cursor=${encodeURIComponent(next)}` : "";
      const data = await postSocialApi(`/api/posts/${postId}/comments${params}`);
      if (token !== request.current) return;
      setComments((current) => next ? [...current, ...data.comments] : data.comments);
      setCursor(data.nextCursor);
    } catch (reason) { if (token === request.current) setError(reason.message); }
    finally { if (token === request.current) setLoading(false); }
  };
  useEffect(() => { load(); return () => { request.current++; }; }, [postId]);
  const add = async (text) => {
    const data = await postSocialApi(`/api/posts/${postId}/comments`, { method: "POST", body: JSON.stringify({ text }) });
    setComments((current) => [data.comment, ...current]); onAdded();
  };
  return <section aria-label="Comments" className="space-y-3 border-t border-ink/10 px-4 py-3">
    <CommentForm onSubmit={add} />
    {comments.map((comment) => <CommentThread key={comment.id} postId={postId} comment={comment} onAdded={onAdded} />)}
    {loading && <p className="text-xs text-ink/50">Loading comments…</p>}
    {error && <p role="alert" className="text-xs text-red-600">{error} <button type="button" onClick={() => load(cursor)}>Retry</button></p>}
    {cursor && !loading && <button type="button" onClick={() => load(cursor)} className="text-xs font-bold text-maroon-700">See more comments</button>}
  </section>;
}
