"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Avatar from "@/components/ui/Avatar";

export default function ProfileFriendsTab({ username, currentUserId = "" }) {
  const [friends, setFriends] = useState([]);
  const [friendCount, setFriendCount] = useState(0);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const loadPage = useCallback(async (nextCursor = "", append = false) => {
    append ? setLoadingMore(true) : setLoading(true);
    setError("");
    try {
      const query = nextCursor ? `?cursor=${encodeURIComponent(nextCursor)}` : "";
      const response = await fetch(`/api/users/${encodeURIComponent(username)}/friends${query}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not load friends.");
      setFriends((current) => append ? [...current, ...(data.friends || [])] : data.friends || []);
      setFriendCount(data.friendCount || 0);
      setCursor(data.nextCursor || null);
    } catch (loadError) {
      setError(loadError.message || "Could not load friends.");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [username]);

  useEffect(() => { loadPage(); }, [loadPage]);

  const act = async (person) => {
    setBusy(person.id); setError("");
    const accept = person.status === "incoming";
    try {
      const response = await fetch(accept ? `/api/friends/requests/${encodeURIComponent(person.requestId)}` : `/api/friends/requests/${encodeURIComponent(person.id)}`, {
        method: accept ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        ...(accept ? { body: JSON.stringify({ action: "accept" }) } : { body: JSON.stringify({}) }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not update friend request.");
      setFriends((items) => items.map((item) => item.id === person.id ? { ...item, status: accept ? "friend" : "outgoing" } : item));
      window.dispatchEvent(new Event("dateNexa:friends-changed"));
      window.dispatchEvent(new Event("dateNexa:notifications-changed"));
    } catch (actionError) {
      setError(actionError.message || "Could not update friend request.");
    } finally { setBusy(""); }
  };

  if (loading) return <p className="rounded-2xl bg-muted p-6 text-center text-sm text-ink/60">Loading friends…</p>;

  return (
    <div className="space-y-4">
      <h2 className="text-base font-bold text-ink">Friends ({friendCount})</h2>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {friends.length ? (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {friends.map((person) => (
            <li key={person.id} className="flex min-w-0 items-center gap-3 rounded-2xl border border-ink/10 bg-surface p-3 shadow-sm">
              <Link href={`/profile/${encodeURIComponent(person.username)}`} aria-label={`View ${person.name}'s profile`} className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon-200">
                <Avatar size={56} tone="soft" src={person.avatar} name={person.name} />
              </Link>
              <Link href={`/profile/${encodeURIComponent(person.username)}`} className="min-w-0 flex-1 truncate text-sm font-bold text-ink hover:underline">{person.name}</Link>
              {currentUserId && String(person.id) === String(currentUserId) ? (
                <span className="text-xs font-medium text-ink/55">You</span>
              ) : (
                person.status === "none" && <button type="button" disabled={!!busy} onClick={() => act(person)} className="rounded-lg bg-maroon-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy === person.id ? "…" : "Add friend"}</button>
              )}
              {person.status === "incoming" && <button type="button" disabled={!!busy} onClick={() => act(person)} className="rounded-lg bg-maroon-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy === person.id ? "…" : "Accept"}</button>}
              {person.status === "outgoing" && <span className="text-xs font-medium text-ink/55">Requested</span>}
              {person.status === "friend" && <span className="text-xs font-medium text-ink/55">Friends</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl bg-muted p-6 text-center text-sm text-ink/60">Nothing here yet.</p>
      )}
      {cursor && <button type="button" onClick={() => loadPage(cursor, true)} disabled={loadingMore} className="mx-auto block rounded-xl bg-maroon-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{loadingMore ? "Loading…" : "More"}</button>}
    </div>
  );
}
