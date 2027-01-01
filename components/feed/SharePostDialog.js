"use client";

import { useEffect, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import { postSocialApi } from "./postSocialApi";

export default function SharePostDialog({ post, onClose, onShared }) {
  const [friends, setFriends] = useState([]);
  const [selected, setSelected] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState("");
  useEffect(() => {
    let active = true;
    setUrl(`${window.location.origin}/posts/${encodeURIComponent(post.id)}`);
    postSocialApi("/api/friends").then((data) => {
      if (active) setFriends((data.friends || []).map((item) => item.user).filter((user) => user?.id));
    }).catch((reason) => { if (active) setError(reason.message); })
      .finally(() => { if (active) setLoading(false); });
    const keydown = (event) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", keydown);
    return () => { active = false; window.removeEventListener("keydown", keydown); };
  }, [post.id, onClose]);
  const send = async () => {
    if (!selected.length || busy) return;
    setBusy(true); setError("");
    try {
      const data = await postSocialApi(`/api/posts/${post.id}/share`, { method: "POST", body: JSON.stringify({ recipientIds: selected }) });
      onShared(data.engagement, data.shared);
      onClose();
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); }
    catch { setError("Select and copy the link below."); }
  };
  const visible = friends.filter((friend) => `${friend.name} ${friend.username}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-label="Share post" className="w-full max-w-md space-y-4 rounded-3xl border border-ink/10 bg-surface p-5 text-ink shadow-2xl">
      <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Share post</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-full bg-muted px-3 py-1 text-xl">×</button></div>
      <p className="text-sm text-ink/60">Send this post to your friends.</p>
      <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search friends" aria-label="Search friends" className="w-full rounded-xl border border-ink/15 bg-muted px-3 py-2 text-sm" />
      <div className="max-h-60 space-y-1 overflow-y-auto">
        {loading && <p className="text-sm text-ink/50">Loading friends…</p>}
        {!loading && !visible.length && <p className="text-sm text-ink/50">No matching friends.</p>}
        {visible.map((friend) => <label key={friend.id} className="flex cursor-pointer items-center gap-3 rounded-xl p-2 hover:bg-muted">
          <Avatar size={36} tone="soft" src={friend.avatar} name={friend.name} />
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{friend.name}</span><span className="block truncate text-xs text-ink/55">@{friend.username}</span></span>
          <input type="checkbox" checked={selected.includes(friend.id)} disabled={!selected.includes(friend.id) && selected.length >= 50}
            onChange={() => setSelected((current) => current.includes(friend.id) ? current.filter((id) => id !== friend.id) : [...current, friend.id])} />
        </label>)}
      </div>
      <button type="button" onClick={send} disabled={!selected.length || busy} className="w-full rounded-xl bg-maroon-700 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy ? "Sending…" : `Send${selected.length ? ` to ${selected.length}` : ""}`}</button>
      <div className="flex gap-2 border-t border-ink/10 pt-3">
        <input readOnly value={url} aria-label="Post link" onFocus={(event) => event.target.select()} className="min-w-0 flex-1 rounded-lg bg-muted px-2 text-xs" />
        <button type="button" onClick={copy} className="rounded-lg border border-ink/15 px-3 py-2 text-xs font-bold">{copied ? "Copied" : "Copy link"}</button>
      </div>
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </section>
  </div>;
}
