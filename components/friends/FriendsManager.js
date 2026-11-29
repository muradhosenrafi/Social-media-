"use client";

import Link from "next/link";
import { useState } from "react";
import Avatar from "@/components/ui/Avatar";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const emptyFriendData = { friends: [], incomingRequests: [], outgoingRequests: [] };

function PersonCard({ person, subtitle, actions, busy }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-ink/10 bg-surface shadow-sm">
      <Link href={`/profile/${encodeURIComponent(person.username)}`} className="block focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon-200">
        <div className="flex h-24 items-center justify-center bg-maroon-100">
          <Avatar size={76} tone="soft" src={person.avatar} name={person.name} />
        </div>
        <div className="px-4 pb-3 pt-3">
          <h2 className="truncate font-bold text-ink">{person.name}</h2>
          <p className="truncate text-sm text-ink/55">@{person.username}</p>
          {subtitle && <p className="mt-1 text-xs font-semibold text-maroon-700">{subtitle}</p>}
        </div>
      </Link>
      {actions?.length > 0 && (
        <div className="grid gap-2 px-4 pb-4">
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              disabled={busy}
              className={`rounded-lg px-3 py-2 text-sm font-semibold transition disabled:cursor-wait disabled:opacity-60 ${action.primary ? "bg-maroon-700 text-white hover:bg-maroon-900" : "bg-muted text-ink hover:bg-maroon-100"}`}
            >
              {busy ? "Saving…" : action.label}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}

export default function FriendsManager({
  mode = "friends",
  initialUsers = [],
  initialCursor = null,
  initialFriendData = null,
  loadFailed = false,
}) {
  const { t } = useLanguage();
  const [users, setUsers] = useState(initialUsers);
  const [cursor, setCursor] = useState(initialCursor);
  const [friendData, setFriendData] = useState(initialFriendData || emptyFriendData);
  const [tab, setTab] = useState(mode === "requests" ? "incoming" : "friends");
  const [busyId, setBusyId] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(loadFailed ? "Could not load friend data. Try again." : "");

  const refreshFriendData = async () => {
    const response = await fetch("/api/friends", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.success) throw new Error(data.message || "Could not refresh friend data.");
    setFriendData(data);
  };

  const mutate = async (key, url, method, body) => {
    setBusyId(key);
    setError("");
    try {
      const response = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || "Could not update friendship.");
      await refreshFriendData();
    } catch (actionError) {
      setError(actionError.message || "Could not update friendship.");
    } finally {
      setBusyId("");
    }
  };

  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const response = await fetch(`/api/users/directory?cursor=${encodeURIComponent(cursor)}`, { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || "Could not load more people.");
      setUsers((current) => {
        const seen = new Set(current.map((user) => user.id));
        return [...current, ...(data.users || []).filter((user) => !seen.has(user.id))];
      });
      setCursor(data.nextCursor || null);
    } catch (loadError) {
      setError(loadError.message || "Could not load more people.");
    } finally {
      setLoadingMore(false);
    }
  };

  const isFriend = (person) => friendData.friends.find((item) => item.user.id === person.id);
  const incoming = (person) => friendData.incomingRequests.find((item) => item.user.id === person.id);
  const outgoing = (person) => friendData.outgoingRequests.find((item) => item.user.id === person.id);

  const renderDirectoryCard = (person) => {
    const friend = isFriend(person);
    const requestIn = incoming(person);
    const requestOut = outgoing(person);
    if (friend) return <PersonCard key={person.id} person={person} subtitle="Friend" busy={busyId === person.id} actions={[
      { label: "Remove friend", onClick: () => mutate(person.id, `/api/friends/${encodeURIComponent(person.id)}`, "DELETE") },
    ]} />;
    if (requestIn) return <PersonCard key={person.id} person={person} subtitle="Sent you a friend request" busy={busyId === requestIn.requestId} actions={[
      { label: "Accept", primary: true, onClick: () => mutate(requestIn.requestId, `/api/friends/requests/${encodeURIComponent(requestIn.requestId)}`, "PATCH", { action: "accept" }) },
      { label: "Delete request", onClick: () => mutate(requestIn.requestId, `/api/friends/requests/${encodeURIComponent(requestIn.requestId)}`, "PATCH", { action: "decline" }) },
    ]} />;
    if (requestOut) return <PersonCard key={person.id} person={person} subtitle="Request pending" busy={busyId === requestOut.requestId} actions={[
      { label: "Cancel request", onClick: () => mutate(requestOut.requestId, `/api/friends/requests/${encodeURIComponent(requestOut.requestId)}`, "DELETE") },
    ]} />;
    return <PersonCard key={person.id} person={person} busy={busyId === person.id} actions={[
      { label: "Add friend", primary: true, onClick: () => mutate(person.id, `/api/friends/requests/${encodeURIComponent(person.id)}`, "POST", {}) },
    ]} />;
  };

  const renderRequestCard = (item, incomingRequest) => (
    <PersonCard
      key={item.requestId}
      person={item.user}
      subtitle={incomingRequest ? "Friend request received" : "Friend request sent"}
      busy={busyId === item.requestId}
      actions={incomingRequest ? [
        { label: "Accept", primary: true, onClick: () => mutate(item.requestId, `/api/friends/requests/${encodeURIComponent(item.requestId)}`, "PATCH", { action: "accept" }) },
        { label: "Delete request", onClick: () => mutate(item.requestId, `/api/friends/requests/${encodeURIComponent(item.requestId)}`, "PATCH", { action: "decline" }) },
      ] : [
        { label: "Pending · Cancel request", onClick: () => mutate(item.requestId, `/api/friends/requests/${encodeURIComponent(item.requestId)}`, "DELETE") },
      ]}
    />
  );

  const tabs = mode === "requests"
    ? [
        { id: "incoming", label: `Received (${friendData.incomingRequests.length})` },
        { id: "outgoing", label: `Sent (${friendData.outgoingRequests.length})` },
      ]
    : [
        { id: "friends", label: `My friends (${friendData.friends.length})` },
        { id: "people", label: "Find people" },
      ];

  let cards = [];
  if (mode === "requests") {
    cards = tab === "incoming"
      ? friendData.incomingRequests.map((item) => renderRequestCard(item, true))
      : friendData.outgoingRequests.map((item) => renderRequestCard(item, false));
  } else if (tab === "friends") {
    cards = friendData.friends.map((item) => (
      <PersonCard
        key={item.requestId}
        person={item.user}
        subtitle="Friend"
        busy={busyId === item.user.id}
        actions={[{ label: "Remove friend", onClick: () => mutate(item.user.id, `/api/friends/${encodeURIComponent(item.user.id)}`, "DELETE") }]}
      />
    ));
  } else {
    // Pending requests belong only in the Received/Sent tabs, not discovery.
    cards = users
      .filter((person) => !isFriend(person) && !incoming(person) && !outgoing(person))
      .map(renderDirectoryCard);
  }

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-ink">{mode === "requests" ? "Friend requests" : t("sidebar.allFriends")}</h1>
      </header>

      <div role="tablist" className="flex gap-2 border-b border-ink/10">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`border-b-2 px-3 py-2 text-sm font-semibold ${tab === item.id ? "border-maroon-700 text-maroon-700" : "border-transparent text-ink/60"}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {cards.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">{cards}</div>
      ) : (
        <p className="rounded-2xl border border-ink/10 bg-surface p-6 text-sm text-ink/60">
          {mode === "requests" ? tab === "incoming" ? "No pending friend requests." : "No sent requests." : tab === "friends" ? "You have not added any friends yet. Find people to add friends." : "No other registered people yet."}
        </p>
      )}

      {mode === "friends" && tab === "people" && cursor && (
        <button type="button" onClick={loadMore} disabled={loadingMore} className="w-full rounded-xl bg-maroon-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">
          {loadingMore ? "Loading…" : "Show more people"}
        </button>
      )}
    </section>
  );
}
