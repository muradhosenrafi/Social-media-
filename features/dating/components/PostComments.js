"use client";

import { useState } from "react";
import { Avatar, Button } from "@/shared/components/ui";
import { ACTION_LABELS } from "../constants";
import { formatBanglaTime } from "../utils";

export default function PostComments({ postId, comments = [], onAddComment }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setError("মন্তব্য লিখুন।");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onAddComment(postId, trimmed);
      setText("");
    } catch (err) {
      setError(err.message || "মন্তব্য পাঠানো যায়নি।");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 space-y-3 border-t border-ink/10 pt-3">
      {comments.length > 0 ? (
        <ul className="space-y-2">
          {comments.map((comment) => (
            <li
              key={comment.id}
              className="flex items-start gap-2 rounded-xl bg-muted/70 px-3 py-2 text-xs"
            >
              <Avatar
                size={26}
                tone="soft"
                src={comment.user?.avatar}
                name={comment.user?.name}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-ink">{comment.user?.name || "সদস্য"}</span>
                  <span className="text-[11px] text-ink/50">
                    {formatBanglaTime(comment.createdAt)}
                  </span>
                </div>
                <p className="mt-0.5 text-ink/85">{comment.text}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-ink/55">{ACTION_LABELS.noComments}</p>
      )}

      <form onSubmit={submit} className="flex items-center gap-2">
        <input
          type="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={500}
          placeholder={ACTION_LABELS.commentPlaceholder}
          className="h-9 min-w-0 flex-1 rounded-full border border-ink/15 bg-muted px-3.5 text-xs text-ink outline-none placeholder:text-ink/50 focus:ring-2 focus:ring-maroon-200"
        />
        <Button type="submit" size="xs" variant="primary" disabled={busy}>
          {busy ? "…" : ACTION_LABELS.sendComment}
        </Button>
      </form>
      {error && (
        <p role="alert" className="text-xs font-semibold text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
