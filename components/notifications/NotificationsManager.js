"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Avatar from "@/components/ui/Avatar";

export default function NotificationsManager() {
  const [notifications, setNotifications] = useState([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      const data = await response.json();
      if (response.ok && data.success) setNotifications(data.notifications || []);
      else setError(data.message || "Could not load notifications.");
    } catch {
      setError("Could not connect to notifications.");
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const markRead = async (notification) => {
    if (notification.read) return;
    setNotifications((items) => items.map((item) => item.id === notification.id ? { ...item, read: true } : item));
    const response = await fetch(`/api/notifications/${notification.id}/read`, { method: "PATCH" });
    if (response.ok) {
      window.dispatchEvent(new Event("dateNexa:notifications-changed"));
    } else {
      setNotifications((items) => items.map((item) => item.id === notification.id ? { ...item, read: false } : item));
      setError("Could not mark notification as seen.");
    }
  };

  const markAllRead = async () => {
    setBusy("read-all"); setError("");
    const response = await fetch("/api/notifications/read-all/read", { method: "PATCH" });
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.success) {
      setNotifications((items) => items.map((item) => ({ ...item, read: true })));
      window.dispatchEvent(new Event("dateNexa:notifications-changed"));
    } else setError(data.message || "Could not mark notifications as seen.");
    setBusy("");
  };

  const deleteOne = async (id) => {
    setBusy(id); setError("");
    const response = await fetch(`/api/notifications/${id}`, { method: "DELETE" });
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.success) {
      setNotifications((items) => items.filter((item) => item.id !== id));
      window.dispatchEvent(new Event("dateNexa:notifications-changed"));
    } else setError(data.message || "Could not delete notification.");
    setBusy("");
  };

  const clearAll = async () => {
    setBusy("delete-all"); setError("");
    const response = await fetch("/api/notifications/all", { method: "DELETE" });
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.success) {
      setNotifications([]);
      window.dispatchEvent(new Event("dateNexa:notifications-changed"));
    } else setError(data.message || "Could not delete notifications.");
    setBusy("");
  };

  const respondToRequest = async (notification, action) => {
    if (!notification.requestId) return;
    setBusy(notification.id); setError("");
    try {
      const response = await fetch(`/api/friends/requests/${notification.requestId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not respond to request.");
      setNotifications((items) => items.filter((item) => item.id !== notification.id));
      window.dispatchEvent(new Event("dateNexa:notifications-changed"));
      window.dispatchEvent(new Event("dateNexa:friends-changed"));
    } catch (err) { setError(err.message || "Could not update friend request."); }
    setBusy("");
  };

  return (
    <div className="space-y-4">
      {notifications.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={markAllRead} disabled={!!busy || notifications.every((item) => item.read)} className="rounded-lg border border-ink/15 px-3 py-2 text-sm font-semibold disabled:opacity-50">Mark all as seen</button>
          <button type="button" onClick={clearAll} disabled={!!busy} className="rounded-lg border border-red-600/25 px-3 py-2 text-sm font-semibold text-red-700 disabled:opacity-50">Delete all</button>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {notifications.length ? (
        <ul className="space-y-3">
          {notifications.map((notification) => (
            <li key={notification.id} className={`rounded-2xl border border-ink/10 p-4 shadow-sm ${notification.read ? "bg-surface" : "bg-maroon-50"}`}>
              <div className="flex items-start gap-3">
                <button type="button" onClick={() => markRead(notification)} aria-label="Mark notification as seen" className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon-200">
                  <Avatar size={48} tone="soft" src={notification.actor?.avatar} name={notification.actor?.name || notification.title} />
                </button>
                <div className="min-w-0 flex-1">
                  {notification.href ? (
                    <Link href={notification.href} onClick={() => markRead(notification)} className="text-sm text-ink hover:underline">
                      <strong>{notification.title}</strong><span className="block mt-1 text-ink/75">{notification.message}</span>
                    </Link>
                  ) : (
                    <button type="button" onClick={() => markRead(notification)} className="text-left text-sm text-ink">
                      <strong>{notification.title}</strong><span className="block mt-1 text-ink/75">{notification.message}</span>
                    </button>
                  )}
                  <time className="mt-1 block text-xs text-ink/55">{new Date(notification.createdAt).toLocaleString()}</time>
                  {notification.type === "friend_request" && notification.requestId && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" disabled={!!busy} onClick={() => respondToRequest(notification, "accept")} className="rounded-lg bg-maroon-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Accept</button>
                      <button type="button" disabled={!!busy} onClick={() => respondToRequest(notification, "decline")} className="rounded-lg border border-ink/15 px-4 py-2 text-sm font-semibold disabled:opacity-50">Delete request</button>
                    </div>
                  )}
                </div>
                <button type="button" disabled={!!busy} onClick={() => deleteOne(notification.id)} className="shrink-0 rounded-lg px-2 py-1 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50" aria-label="Delete notification">Delete</button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-ink/10 bg-surface p-6 text-sm text-ink/60">You&apos;re all caught up.</p>
      )}
    </div>
  );
}
