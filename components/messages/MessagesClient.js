"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const EMOJIS = ["❤️", "😂", "🥰", "👍", "😮", "😢", "🙏", "🔥"];
const IMAGE_FORMATS = ["jpg", "jpeg", "png", "webp", "gif", "avif"];
const VIDEO_FORMATS = ["mp4", "webm", "mov", "m4v"];

function attachmentKind(file) {
  const extension = file?.name?.split(".").pop()?.toLowerCase() || "";
  if (IMAGE_FORMATS.includes(extension)) return "image";
  if (VIDEO_FORMATS.includes(extension)) return "video";
  return "raw";
}

function formatTime(value, lang, full = false) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-US", full
    ? { dateStyle: "medium", timeStyle: "short" }
    : { hour: "numeric", minute: "2-digit" }).format(date);
}

function shortPreview(message, copy) {
  if (!message) return copy.start;
  if (message.deleted) return copy.removed;
  if (message.text) return message.text;
  if (message.media?.resourceType === "video") return `🎥 ${copy.video}`;
  if (message.media?.resourceType === "raw") return `📎 ${copy.document}`;
  if (message.media) return `📷 ${copy.photo}`;
  return copy.start;
}

export default function MessagesClient() {
  const { lang } = useLanguage();
  const bn = lang === "bn";
  const copy = bn ? {
    title: "মেসেজ", search: "নাম বা ইউজারনেম খুঁজুন", people: "সদস্য", chats: "চ্যাট",
    all: "সব", unread: "অপঠিত", newChat: "নতুন মেসেজ", noMatch: "মিল পাওয়া যায়নি",
    openChat: "চ্যাট খুলুন", startChat: "মেসেজ", loadMore: "আরও সদস্য দেখুন", peopleLoading: "সদস্য লোড হচ্ছে…", noPeople: "কোনো সদস্য পাওয়া যায়নি।", peopleError: "সদস্যদের তালিকা লোড করা যায়নি।",
    block: "ব্লক করুন", unblock: "আনব্লক করুন", deleteChat: "চ্যাট মুছুন", viewProfile: "প্রোফাইল দেখুন",
    blockedList: "ব্লক করা সদস্য",
    blocked: "ব্লক করা",
    blockedByMe: "আপনি এই সদস্যকে ব্লক করেছেন। মেসেজ করতে আনব্লক করুন।", blockedYou: "এই সদস্য আপনাকে ব্লক করেছেন।",
    edit: "এডিট", save: "সেভ", cancel: "বাতিল", edited: "এডিট করা হয়েছে",
    empty: "কোনো চ্যাট নেই", pickFriend: "চ্যাট শুরু করতে একজন সদস্য বেছে নিন", start: "কথোপকথন শুরু করুন",
    noFriends: "কথোপকথন শুরু করতে নিচের সদস্যদের থেকে কাউকে বেছে নিন।", messagePlaceholder: "মেসেজ লিখুন…", send: "পাঠান",
    attach: "ফাইল সংযুক্ত করুন", photoVideo: "ছবি বা ভিডিও", document: "ডকুমেন্ট", online: "ব্যক্তিগত কথোপকথন", typing: "লিখছেন…", seen: "দেখেছেন",
    delivered: "পৌঁছেছে", sent: "পাঠানো হয়েছে", removed: "মেসেজ সরানো হয়েছে", photo: "ছবি",
    video: "ভিডিও", remove: "মুছুন", loadError: "মেসেজ লোড করা যায়নি।", sendError: "মেসেজ পাঠানো যায়নি।",
    upload: "মিডিয়া আপলোড হচ্ছে…", back: "চ্যাট তালিকা",
    uploadLimit: "ছবি ১০ MB, ভিডিও ১০০ MB, ডকুমেন্ট ২০ MB-এর মধ্যে রাখুন।", emptyMessage: "মেসেজ লিখুন অথবা ফাইল যোগ করুন।",
  } : {
    title: "Messages", search: "Search by name or username", people: "People", chats: "Chats",
    all: "All", unread: "Unread", newChat: "New message", noMatch: "No matching conversations",
    openChat: "Open chat", startChat: "Message", loadMore: "Load more people", peopleLoading: "Loading people…", noPeople: "No people found.", peopleError: "Could not load the member directory.",
    block: "Block", unblock: "Unblock", deleteChat: "Delete chat", viewProfile: "View profile",
    blockedList: "Blocked members",
    blocked: "Blocked",
    blockedByMe: "You blocked this member. Unblock them to send messages.", blockedYou: "This member blocked you.",
    edit: "Edit", save: "Save", cancel: "Cancel", edited: "Edited",
    empty: "No conversations yet", pickFriend: "Choose a member to start chatting", start: "Start the conversation",
    noFriends: "Choose someone from People to start a conversation.", messagePlaceholder: "Write a message…", send: "Send",
    attach: "Attach a file", photoVideo: "Photo or video", document: "Document", online: "Private conversation", typing: "is typing…", seen: "Seen",
    delivered: "Delivered", sent: "Sent", removed: "Message removed", photo: "Photo",
    video: "Video", remove: "Remove", loadError: "Could not load messages.", sendError: "Could not send message.",
    upload: "Uploading media…", back: "Back to chats",
    uploadLimit: "Keep photos under 10 MB, videos under 100 MB, and documents under 20 MB.", emptyMessage: "Write a message or attach a file.",
  };

  const [conversations, setConversations] = useState([]);
  const [directoryUsers, setDirectoryUsers] = useState([]);
  const [directoryCursor, setDirectoryCursor] = useState(null);
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [directoryMoreLoading, setDirectoryMoreLoading] = useState(false);
  const [directoryError, setDirectoryError] = useState("");
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [activeId, setActiveId] = useState("");
  const [peer, setPeer] = useState(null);
  const [messages, setMessages] = useState([]);
  const [historyCursor, setHistoryCursor] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const historyLoaded = useRef(false);
  const [query, setQuery] = useState("");
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [startingId, setStartingId] = useState("");
  const [blockBusy, setBlockBusy] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [editText, setEditText] = useState("");
  const [editBusy, setEditBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [threadLoading, setThreadLoading] = useState(false);
  const [error, setError] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [reactionFor, setReactionFor] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [menuConversationId, setMenuConversationId] = useState("");
  const [menuMessageId, setMenuMessageId] = useState("");
  const [attachmentOpen, setAttachmentOpen] = useState(false);
  const [peerStatus, setPeerStatus] = useState({ blockedByMe: false, blockedYou: false });
  const threadRef = useRef(null);
  const fileRef = useRef(null);
  const documentRef = useRef(null);
  const searchRef = useRef(null);
  const stickToBottom = useRef(true);
  const typingSentAt = useRef(0);
  const threadRequestId = useRef(0);
  const directorySearchRef = useRef("");
  const copyRef = useRef(copy);
  copyRef.current = copy;
  directorySearchRef.current = query.trim();

  const api = useCallback(async (path, options = {}) => {
    const response = await fetch(`/api/messages${path}`, {
      ...options,
      headers: { ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...(options.headers || {}) },
      cache: "no-store",
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.success) throw new Error(data.message || copyRef.current.loadError);
    return data;
  }, []);

  const loadConversations = useCallback(async () => {
    const data = await api("/conversations");
    setConversations(data.conversations || []);
    return data.conversations || [];
  }, [api]);

  const loadThread = useCallback(async (id, markRead = true, requestId = threadRequestId.current) => {
    if (!id) return;
    const data = await api(`/conversations/${encodeURIComponent(id)}`);
    if (requestId !== threadRequestId.current) return;
    const thread = threadRef.current;
    stickToBottom.current = !thread || thread.scrollHeight - thread.scrollTop - thread.clientHeight < 140;
    setPeer(data.peer || null);
    setPeerStatus({ blockedByMe: data.blockedByMe === true, blockedYou: data.blockedYou === true });
    const latest = data.messages || [];
    setMessages((current) => {
      if (!historyLoaded.current) return latest;
      const ids = new Set(latest.map((message) => message.id));
      const first = latest[0];
      return [...current.filter((message) => !ids.has(message.id) && (!first || new Date(message.createdAt) <= new Date(first.createdAt))), ...latest];
    });
    if (!historyLoaded.current) setHistoryCursor(data.hasMore ? { before: data.nextBefore, beforeId: data.nextBeforeId } : null);
    if (markRead && latest.some((message) => !message.isMine && !message.readAt && !message.deleted)) {
      await api(`/conversations/${encodeURIComponent(id)}/read`, { method: "PATCH", body: "{}" });
      if (requestId !== threadRequestId.current) return;
      setConversations((current) => current.map((conversation) => conversation.id === id ? { ...conversation, unreadCount: 0 } : conversation));
    }
  }, [api]);

  const loadOlder = async () => {
    if (!activeId || !historyCursor || historyLoading) return;
    const requestId = threadRequestId.current;
    setHistoryLoading(true);
    try {
      const params = new URLSearchParams(historyCursor);
      const data = await api(`/conversations/${encodeURIComponent(activeId)}?${params}`);
      if (requestId !== threadRequestId.current) return;
      const node = threadRef.current;
      const oldHeight = node?.scrollHeight || 0;
      const oldTop = node?.scrollTop || 0;
      historyLoaded.current = true;
      stickToBottom.current = false;
      setMessages((current) => {
        const ids = new Set(current.map((message) => message.id));
        return [...(data.messages || []).filter((message) => !ids.has(message.id)), ...current];
      });
      setHistoryCursor(data.hasMore ? { before: data.nextBefore, beforeId: data.nextBeforeId } : null);
      window.requestAnimationFrame(() => {
        if (node && requestId === threadRequestId.current) node.scrollTop = oldTop + node.scrollHeight - oldHeight;
      });
    } catch (reason) {
      if (requestId === threadRequestId.current) setError(reason.message || copyRef.current.loadError);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api("/conversations"), api("/blocked").catch(() => ({ users: [] }))]).then(([conversationData, blockedData]) => {
      if (!active) return;
      const items = conversationData.conversations || [];
      setConversations(items);
      setBlockedUsers(blockedData.users || []);
      if (items[0]) setActiveId(items[0].id);
    }).catch((reason) => { if (active) setError(reason.message || copyRef.current.loadError); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [api]);

  useEffect(() => {
    let active = true;
    setDirectoryLoading(true);
    setDirectoryError("");
    setDirectoryUsers([]);
    setDirectoryCursor(null);
    const timer = window.setTimeout(async () => {
      const params = new URLSearchParams();
      const search = query.trim();
      if (search) params.set("q", search);
      try {
        const response = await fetch(`/api/users/directory${params.size ? `?${params.toString()}` : ""}`, { cache: "no-store" });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.success) throw new Error(data.message || copyRef.current.peopleError);
        if (!active) return;
        setDirectoryUsers(data.users || []);
        setDirectoryCursor(data.nextCursor || null);
      } catch (reason) {
        if (active) setDirectoryError(reason.message || copyRef.current.peopleError);
      } finally {
        if (active) setDirectoryLoading(false);
      }
    }, 220);
    return () => { active = false; window.clearTimeout(timer); };
  }, [query]);

  useEffect(() => {
    const requestId = ++threadRequestId.current;
    historyLoaded.current = false;
    setHistoryCursor(null);
    setHistoryLoading(false);
    if (!activeId) { setPeer(null); setMessages([]); return undefined; }
    setMessages([]);
    setThreadLoading(true);
    stickToBottom.current = true;
    let active = true;
    let refreshing = false;
    const refresh = () => {
      if (refreshing) return;
      refreshing = true;
      loadThread(activeId, true, requestId)
        .catch((reason) => { if (active && requestId === threadRequestId.current) setError(reason.message || copyRef.current.loadError); })
        .finally(() => { refreshing = false; if (active && requestId === threadRequestId.current) setThreadLoading(false); });
    };
    refresh();
    const poll = () => {
      if (document.visibilityState !== "visible") return;
      refresh();
      loadConversations().catch(() => {});
    };
    const timer = window.setInterval(poll, 8000);
    document.addEventListener("visibilitychange", poll);
    return () => { active = false; window.clearInterval(timer); document.removeEventListener("visibilitychange", poll); };
  }, [activeId, loadConversations, loadThread]);

  useEffect(() => {
    if (threadRef.current && stickToBottom.current) threadRef.current.scrollTop = threadRef.current.scrollHeight;
  }, [messages, activeId]);

  useEffect(() => {
    if (!file) { setPreview(""); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const visibleConversations = useMemo(() => conversations.filter((conversation) => {
    const target = `${conversation.peer?.name || ""} ${conversation.peer?.username || ""}`.toLowerCase();
    return target.includes(query.toLowerCase()) && (!unreadOnly || conversation.unreadCount > 0);
  }), [conversations, query, unreadOnly]);
  const visiblePeople = useMemo(() => {
    if (unreadOnly) return [];
    const byId = new Map();
    directoryUsers.forEach((person) => {
      if (!person?.id) return;
      const target = `${person.name || ""} ${person.username || ""}`.toLowerCase();
      if (target.includes(query.trim().toLowerCase())) {
        const existing = byId.get(person.id);
        byId.set(person.id, { ...existing, ...person, avatar: person.avatar || existing?.avatar || null });
      }
    });
    return [...byId.values()];
  }, [directoryUsers, query, unreadOnly]);
  const activeConversation = conversations.find((conversation) => conversation.id === activeId);

  const loadMorePeople = async () => {
    if (!directoryCursor || directoryMoreLoading) return;
    setDirectoryMoreLoading(true);
    setDirectoryError("");
    const requestedSearch = query.trim();
    const params = new URLSearchParams({ cursor: directoryCursor });
    if (requestedSearch) params.set("q", requestedSearch);
    try {
      const response = await fetch(`/api/users/directory?${params.toString()}`, { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || copyRef.current.peopleError);
      if (requestedSearch !== directorySearchRef.current) return;
      setDirectoryUsers((current) => {
        const merged = new Map(current.map((person) => [person.id, person]));
        (data.users || []).forEach((person) => {
          const existing = merged.get(person.id);
          merged.set(person.id, { ...existing, ...person, avatar: person.avatar || existing?.avatar || null });
        });
        return [...merged.values()];
      });
      setDirectoryCursor(data.nextCursor || null);
    } catch (reason) { setDirectoryError(reason.message || copyRef.current.peopleError); }
    finally { setDirectoryMoreLoading(false); }
  };

  const startChat = async (friend) => {
    setError("");
    setStartingId(friend.id);
    try {
      const data = await api("/conversations", { method: "POST", body: JSON.stringify({ userId: friend.id }) });
      await loadConversations();
      setPeer(data.conversation.peer || friend);
      setPeerStatus({ blockedByMe: false, blockedYou: false });
      setActiveId(data.conversation.id);
    } catch (reason) { setError(reason.message || copy.sendError); }
    finally { setStartingId(""); }
  };

  const chooseFile = (event) => {
    const selected = event.target.files?.[0];
    event.target.value = "";
    if (!selected) return;
    const extension = selected.name.split(".").pop()?.toLowerCase() || "";
    const image = IMAGE_FORMATS.includes(extension) && (selected.type.startsWith("image/") || !selected.type || selected.type === "application/octet-stream");
    const video = VIDEO_FORMATS.includes(extension) && (selected.type.startsWith("video/") || !selected.type || selected.type === "application/octet-stream");
    const document = ["pdf", "txt", "doc", "docx", "xls", "xlsx", "ppt", "pptx"].includes(extension);
    const max = image ? 10 * 1024 * 1024 : video ? 100 * 1024 * 1024 : 20 * 1024 * 1024;
    if ((!image && !video && !document) || selected.size > max) { setError(copy.uploadLimit); return; }
    setError("");
    setAttachmentOpen(false);
    setFile(selected);
  };

  const uploadAttachment = async (selected) => {
    const resourceType = attachmentKind(selected);
    const signature = await api("/upload-signature", { method: "POST", body: JSON.stringify({ resourceType }) });
    const body = new FormData();
    body.append("file", selected);
    body.append("api_key", signature.apiKey);
    body.append("timestamp", String(signature.timestamp));
    body.append("public_id", signature.publicId);
    body.append("overwrite", String(signature.overwrite));
    body.append("signature", signature.signature);
    const response = await fetch(`https://api.cloudinary.com/v1_1/${signature.cloudName}/${resourceType}/upload`, { method: "POST", body });
    const uploaded = await response.json().catch(() => ({}));
    if (!response.ok || !uploaded.secure_url) throw new Error(uploaded.error?.message || copyRef.current.sendError);
    return { secureUrl: uploaded.secure_url, publicId: uploaded.public_id, resourceType: uploaded.resource_type, format: uploaded.format, bytes: uploaded.bytes, width: uploaded.width, height: uploaded.height, duration: uploaded.duration, version: uploaded.version, signature: uploaded.signature, fileName: selected.name };
  };

  const send = async (event) => {
    event?.preventDefault();
    const cleanText = text.trim();
    if (!activeId || (!cleanText && !file) || busy) return;
    stickToBottom.current = true;
    setBusy(true); setError("");
    try {
      const media = file ? await uploadAttachment(file) : null;
      await api(`/conversations/${encodeURIComponent(activeId)}/messages`, { method: "POST", body: JSON.stringify({ text: cleanText, media }) });
      setText(""); setFile(null); setEmojiOpen(false);
      await Promise.all([loadThread(activeId, true), loadConversations()]);
      await api(`/conversations/${encodeURIComponent(activeId)}/typing`, { method: "PATCH", body: JSON.stringify({ typing: false }) }).catch(() => {});
    } catch (reason) { setError(reason.message || copy.sendError); }
    finally { setBusy(false); }
  };

  const updateDraft = (value) => {
    setText(value);
    if (!activeId || Date.now() - typingSentAt.current < 2500) return;
    typingSentAt.current = Date.now();
    api(`/conversations/${encodeURIComponent(activeId)}/typing`, { method: "PATCH", body: JSON.stringify({ typing: true }) }).catch(() => {});
  };

  const removeMessage = async (messageId) => {
    try {
      const data = await api(`/conversations/${encodeURIComponent(activeId)}/messages/${encodeURIComponent(messageId)}`, { method: "DELETE" });
      setMessages((current) => current.map((message) => message.id === messageId ? data.message : message));
    } catch (reason) { setError(reason.message || copy.sendError); }
  };

  const reactToMessage = async (messageId, emoji) => {
    try {
      const data = await api(`/conversations/${encodeURIComponent(activeId)}/messages/${encodeURIComponent(messageId)}/reaction`, { method: "PATCH", body: JSON.stringify({ emoji }) });
      setMessages((current) => current.map((message) => message.id === messageId ? data.message : message));
    } catch (reason) { setError(reason.message || copy.sendError); }
  };

  const editMessage = async () => {
    const cleanText = editText.trim();
    if (!activeId || !editingId || !cleanText || editBusy) return;
    setEditBusy(true);
    setError("");
    try {
      const data = await api(`/conversations/${encodeURIComponent(activeId)}/messages/${encodeURIComponent(editingId)}`, {
        method: "PATCH", body: JSON.stringify({ text: cleanText }),
      });
      setMessages((current) => current.map((message) => message.id === editingId ? data.message : message));
      setEditingId("");
      setEditText("");
      await loadConversations();
    } catch (reason) { setError(reason.message || copy.sendError); }
    finally { setEditBusy(false); }
  };

  const toggleBlock = async (conversationId) => {
    const conversation = conversations.find((item) => item.id === conversationId);
    const currentlyBlockedByMe = conversation ? conversation.blockedByMe : blockedUsers.some((item) => item.conversationId === conversationId) || peerStatus.blockedByMe;
    if (!conversationId || blockBusy) return;
    setBlockBusy(true);
    setError("");
    try {
      const data = await api(`/conversations/${encodeURIComponent(conversationId)}/block`, { method: currentlyBlockedByMe ? "DELETE" : "PUT", body: currentlyBlockedByMe ? undefined : "{}" });
      const status = { blockedByMe: data.blockedByMe === true, blockedYou: data.blockedYou === true };
      if (activeId === conversationId) setPeerStatus((current) => ({ ...current, ...status }));
      setConversations((current) => current.map((item) => item.id === conversationId ? { ...item, ...status } : item));
      if (status.blockedByMe) {
        const blockedPeer = conversation?.peer || (peer?.id ? peer : null);
        if (blockedPeer) setBlockedUsers((current) => [...current.filter((item) => item.conversationId !== conversationId), { ...blockedPeer, conversationId, blockedAt: new Date().toISOString() }]);
      } else {
        setBlockedUsers((current) => current.filter((item) => item.conversationId !== conversationId));
      }
      setMenuConversationId("");
    } catch (reason) { setError(reason.message || copy.sendError); }
    finally { setBlockBusy(false); }
  };

  const deleteChat = async (conversationId) => {
    if (!conversationId) return;
    try {
      await api(`/conversations/${encodeURIComponent(conversationId)}`, { method: "DELETE" });
      setConversations((current) => current.filter((item) => item.id !== conversationId));
      setMenuConversationId("");
      if (activeId === conversationId) {
        setActiveId("");
        setPeer(null);
        setMessages([]);
        setText("");
        setFile(null);
        setPeerStatus({ blockedByMe: false, blockedYou: false });
      }
    } catch (reason) { setError(reason.message || copy.sendError); }
  };

  const openConversation = (conversation) => {
    setPeer(conversation.peer);
    setPeerStatus({ blockedByMe: conversation.blockedByMe === true, blockedYou: conversation.blockedYou === true });
    setActiveId(conversation.id);
    setError("");
    setMenuConversationId("");
  };

  const renderConversationActions = (conversationId) => {
    const conversation = conversations.find((item) => item.id === conversationId);
    if (!conversation) return null;
    return (
      <div className="absolute right-2 top-12 z-30 min-w-44 overflow-hidden rounded-2xl border border-ink/10 bg-surface p-1.5 shadow-xl" role="menu">
        <Link href={`/profile/${encodeURIComponent(conversation.peer?.username || "")}`} onClick={() => setMenuConversationId("")} className="block rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-muted" role="menuitem">{copy.viewProfile}</Link>
        <button type="button" role="menuitem" disabled={blockBusy || (conversation.blockedYou && !conversation.blockedByMe)} onClick={() => toggleBlock(conversationId)} className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45">{blockBusy ? "…" : conversation.blockedByMe ? copy.unblock : copy.block}</button>
        <button type="button" role="menuitem" onClick={() => deleteChat(conversationId)} className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-500/10">{copy.deleteChat}</button>
      </div>
    );
  };

  return (
    <section className="messages-page mx-auto w-full pb-4">
      <div className="mb-5 flex items-end justify-between gap-4 px-1">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-maroon-700">DateNexa · Community</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{copy.title}</h1>
          <p className="mt-1 text-sm text-ink/55">{bn ? "সব সদস্যের সঙ্গে কথা বলুন, ছবি ও ফাইল শেয়ার করুন।" : "Message any member and share photos or files."}</p>
        </div>
        <span className="hidden items-center gap-2 rounded-full border border-ink/10 bg-surface/80 px-3 py-2 text-xs font-semibold text-ink/55 sm:flex">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          {bn ? "ব্যক্তিগত চ্যাট" : "Private chats"}
        </span>
      </div>

      <div className="messages-workspace">
        <aside className={`${activeId ? "hidden md:flex" : "flex"} min-h-0 flex-col border-r border-ink/10 bg-surface`}>
          <div className="border-b border-ink/10 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-ink">{copy.chats}</h2>
              <button type="button" onClick={() => { setUnreadOnly(false); setQuery(""); searchRef.current?.focus(); }} className="rounded-full bg-maroon-50 px-3 py-2 text-xs font-bold text-maroon-700 hover:bg-maroon-100" title={copy.newChat}>
                <span aria-hidden="true">＋ </span>{copy.newChat}
              </button>
            </div>
            <label className="messages-list-search mt-4 flex items-center gap-2 rounded-2xl border border-ink/10 bg-muted/80 px-3.5 py-3 text-sm text-ink/50">
              <span aria-hidden="true" className="text-lg leading-none">⌕</span><input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={copy.search} className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink/50" />
              {query && <button type="button" onClick={() => setQuery("")} className="rounded-full px-1 text-lg leading-none text-ink/45 hover:text-ink" aria-label={bn ? "অনুসন্ধান মুছুন" : "Clear search"}>×</button>}
            </label>
            <div className="mt-3 flex gap-2" role="group" aria-label={bn ? "চ্যাট ফিল্টার" : "Chat filters"}>
              <button type="button" aria-pressed={!unreadOnly} onClick={() => setUnreadOnly(false)} className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${!unreadOnly ? "bg-maroon-700 text-white" : "bg-muted text-ink/55 hover:text-ink"}`}>{copy.all}</button>
              <button type="button" aria-pressed={unreadOnly} onClick={() => setUnreadOnly(true)} className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${unreadOnly ? "bg-maroon-700 text-white" : "bg-muted text-ink/55 hover:text-ink"}`}>{copy.unread}</button>
            </div>
          </div>
          <div className="messages-list-scroll min-h-0 flex-1 overflow-y-auto p-2 sm:p-3">
            {loading && <p className="p-4 text-sm text-ink/55">{bn ? "লোড হচ্ছে…" : "Loading…"}</p>}
            {!loading && visibleConversations.length === 0 && <p className="px-3 py-5 text-center text-sm text-ink/55">{query || unreadOnly ? copy.noMatch : copy.empty}</p>}
            {visibleConversations.map((conversation) => (
              <div key={conversation.id} className="relative mb-1">
                <button type="button" aria-current={activeId === conversation.id ? "true" : undefined} onClick={() => openConversation(conversation)} className={`flex w-full items-center gap-3 rounded-2xl border p-3 pr-10 text-left transition ${activeId === conversation.id ? "border-maroon-200 bg-maroon-50 shadow-sm" : "border-transparent hover:bg-muted"}`}>
                  <span className="relative shrink-0"><Avatar size={48} tone="soft" src={conversation.peer?.avatar} name={conversation.peer?.name} />{conversation.typing && <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-surface bg-emerald-500" />}</span>
                  <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><span className="truncate text-sm font-bold text-ink">{conversation.peer?.name}</span><span className="shrink-0 text-[10px] text-ink/50">{formatTime(conversation.lastMessageAt, lang)}</span></span><span className="mt-1 flex items-center justify-between gap-2"><span className={`truncate text-xs ${conversation.unreadCount ? "font-semibold text-ink" : "text-ink/55"}`}>{conversation.typing ? <span className="text-emerald-700">{copy.typing}</span> : shortPreview(conversation.lastMessage, copy)}</span>{conversation.unreadCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-maroon-700 px-1 text-[10px] font-bold text-white">{conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}</span>}</span></span>
                </button>
                <button type="button" aria-label={bn ? "চ্যাট অপশন" : "Chat options"} aria-expanded={menuConversationId === `list:${conversation.id}`} onClick={() => setMenuConversationId((current) => current === `list:${conversation.id}` ? "" : `list:${conversation.id}`)} className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-ink/50 shadow-sm hover:text-ink">···</button>
                {menuConversationId === `list:${conversation.id}` && renderConversationActions(conversation.id)}
              </div>
            ))}
            {!unreadOnly && <section className="mt-4 border-t border-ink/10 pt-4">
              <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-ink/45">{copy.people}</p>
              {visiblePeople.map((person) => {
                const conversation = conversations.find((item) => item.peer?.id === person.id);
                const blocked = person.blockedByMe === true || person.blockedYou === true || blockedUsers.some((item) => item.id === person.id) || conversation?.blockedByMe || conversation?.blockedYou;
                return <div key={person.id} className="flex items-center gap-2 rounded-xl p-2 hover:bg-muted/70">
                  <Link href={`/profile/${encodeURIComponent(person.username)}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-maroon-300">
                    <Avatar size={40} tone="soft" src={person.avatar} name={person.name} />
                    <span className="min-w-0"><span className="block truncate text-sm font-semibold text-ink">{person.name}</span><span className="block truncate text-[11px] text-ink/50">@{person.username}</span></span>
                  </Link>
                  <button type="button" disabled={startingId === person.id || blocked} onClick={() => conversation ? openConversation(conversation) : startChat(person)} className="shrink-0 rounded-full bg-maroon-50 px-2.5 py-1.5 text-[10px] font-bold text-maroon-700 hover:bg-maroon-100 disabled:cursor-not-allowed disabled:opacity-55" aria-label={`${blocked ? copy.blocked : conversation ? copy.openChat : copy.startChat}: ${person.name}`}>
                    {startingId === person.id ? "…" : blocked ? copy.blocked : conversation ? copy.openChat : copy.startChat}
                  </button>
                </div>;
              })}
              {directoryLoading && <p className="px-3 py-3 text-xs text-ink/50">{copy.peopleLoading}</p>}
              {!directoryLoading && !visiblePeople.length && !directoryError && <p className="px-3 py-3 text-xs text-ink/50">{copy.noPeople}</p>}
              {directoryError && <p className="px-3 py-3 text-xs text-rose-700">{directoryError}</p>}
              {directoryCursor && !directoryLoading && <button type="button" disabled={directoryMoreLoading} onClick={loadMorePeople} className="mt-2 w-full rounded-xl border border-ink/10 px-3 py-2 text-xs font-semibold text-ink/60 hover:bg-muted disabled:opacity-50">{directoryMoreLoading ? copy.peopleLoading : copy.loadMore}</button>}
            </section>}
            {blockedUsers.length > 0 && <section className="mt-4 border-t border-ink/10 pt-4">
              <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-ink/45">{copy.blockedList}</p>
              {blockedUsers.map((friend) => <div key={friend.id} className="flex items-center gap-2 rounded-xl px-3 py-2">
                <Avatar size={34} tone="soft" src={friend.avatar} name={friend.name} />
                <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink">{friend.name}</span>
                <button type="button" disabled={blockBusy} onClick={() => toggleBlock(friend.conversationId)} className="rounded-full bg-muted px-3 py-1.5 text-[10px] font-bold text-ink/70 hover:text-maroon-700 disabled:opacity-50">{blockBusy ? "…" : copy.unblock}</button>
              </div>)}
            </section>}
          </div>
        </aside>

        <div className={`messages-thread-pane ${activeId ? "flex" : "hidden md:flex"} min-h-0 min-w-0 flex-col bg-surface`}>
          {activeId && peer ? <>
            <header className="flex items-center gap-3 border-b border-ink/10 bg-surface/90 px-3 py-3 sm:px-5">
              <button type="button" onClick={() => setActiveId("")} className="flex h-9 w-9 items-center justify-center rounded-full text-2xl text-ink/60 hover:bg-muted md:hidden" aria-label={copy.back}>‹</button>
              <Link href={`/profile/${encodeURIComponent(peer.username)}`} className="shrink-0"><Avatar size={42} tone="soft" src={peer.avatar} name={peer.name} /></Link>
              <div className="min-w-0 flex-1"><Link href={`/profile/${encodeURIComponent(peer.username)}`} className="truncate text-sm font-bold text-ink hover:text-maroon-700">{peer.name}</Link><p className="truncate text-xs text-ink/50">@{peer.username} · {activeConversation?.typing ? <span className="font-semibold text-emerald-700">{copy.typing}</span> : copy.online}</p></div>
              <div className="relative">
                <button type="button" aria-label={bn ? "চ্যাট অপশন" : "Chat options"} aria-expanded={menuConversationId === `header:${activeId}`} onClick={() => setMenuConversationId((current) => current === `header:${activeId}` ? "" : `header:${activeId}`)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/10 text-lg text-ink/55 hover:bg-muted">···</button>
                {menuConversationId === `header:${activeId}` && renderConversationActions(activeId)}
              </div>
              <a href={`/profile/${encodeURIComponent(peer.username)}`} aria-label={bn ? "প্রোফাইল দেখুন" : "View profile"} title={bn ? "প্রোফাইল দেখুন" : "View profile"} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/10 text-lg text-maroon-700 hover:bg-maroon-50">ⓘ</a>
            </header>

            <div ref={threadRef} onScroll={(event) => { const node = event.currentTarget; stickToBottom.current = node.scrollHeight - node.scrollTop - node.clientHeight < 140; }} className="messages-thread-scroll min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6 sm:py-6">
              {threadLoading && <p className="py-8 text-center text-sm text-ink/50">{bn ? "মেসেজ লোড হচ্ছে…" : "Loading messages…"}</p>}
              {historyCursor && <div className="mb-4 text-center"><button type="button" onClick={loadOlder} disabled={historyLoading} className="rounded-full border border-ink/15 px-4 py-2 text-xs font-semibold text-ink/70 hover:bg-muted disabled:opacity-50">{historyLoading ? (bn ? "লোড হচ্ছে…" : "Loading…") : (bn ? "আগের মেসেজ দেখুন" : "Load older messages")}</button></div>}
              {!threadLoading && !messages.length && <div className="mx-auto mt-10 max-w-xs text-center"><Avatar size={72} tone="soft" src={peer.avatar} name={peer.name} /><h3 className="mt-3 font-bold text-ink">{peer.name}</h3><p className="mt-1 text-sm text-ink/55">{copy.start}</p></div>}
              {messages.map((message, index) => {
                const previous = messages[index - 1];
                const showDay = !previous || new Date(previous.createdAt).toDateString() !== new Date(message.createdAt).toDateString();
                return <div key={message.id}>
                  {showDay && <p className="my-5 text-center text-[11px] font-semibold text-ink/45">{formatTime(message.createdAt, lang, true)}</p>}
                  <div className={`group mb-2 flex items-end gap-2 ${message.isMine ? "justify-end" : "justify-start"}`}>
                    {!message.isMine && <Avatar size={28} tone="soft" src={peer.avatar} name={peer.name} />}
                    <div className={`messages-bubble relative max-w-[min(82%,560px)] rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 ${message.isMine ? "rounded-br-md bg-maroon-700 text-white" : "rounded-bl-md bg-muted text-ink"}`}>
                      {editingId === message.id ? (
                        <div className="w-[min(70vw,460px)]">
                          <textarea autoFocus value={editText} maxLength={4000} onChange={(event) => setEditText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); editMessage(); } }} className="min-h-20 w-full resize-y rounded-xl border border-white/30 bg-white/15 p-2.5 text-sm text-inherit outline-none focus:ring-2 focus:ring-white/40" />
                          <div className="mt-2 flex justify-end gap-2">
                            <button type="button" onClick={() => { setEditingId(""); setEditText(""); }} className="rounded-full px-3 py-1.5 text-xs font-semibold opacity-80 hover:bg-white/15">{copy.cancel}</button>
                            <button type="button" disabled={editBusy || !editText.trim()} onClick={editMessage} className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink disabled:opacity-50">{editBusy ? "…" : copy.save}</button>
                          </div>
                        </div>
                      ) : <>
                        {message.media?.resourceType === "image" && <a href={message.media.secureUrl} target="_blank" rel="noreferrer" className="mb-2 block overflow-hidden rounded-xl bg-black/5"><img src={message.media.secureUrl} alt={bn ? "সংযুক্ত ছবি" : "Attached photo"} loading="lazy" className="max-h-72 w-full object-contain" /></a>}
                        {message.media?.resourceType === "video" && <video src={message.media.secureUrl} controls playsInline preload="metadata" className="mb-2 max-h-72 w-full rounded-xl bg-black" />}
                        {message.media?.resourceType === "raw" && <a href={message.media.secureUrl} target="_blank" rel="noreferrer" download={message.media.fileName || undefined} className={`mb-2 flex min-w-52 items-center gap-3 rounded-xl border px-3 py-2.5 ${message.isMine ? "border-white/20 bg-white/10" : "border-ink/10 bg-surface/70"}`}><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-maroon-500/10 text-lg text-maroon-700">▤</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold">{message.media.fileName || copy.document}</span><span className={`mt-0.5 block text-[10px] uppercase ${message.isMine ? "text-white/60" : "text-ink/45"}`}>{message.media.format || copy.document}</span></span><span aria-hidden="true" className="text-base">↓</span></a>}
                        <p className={`whitespace-pre-wrap break-words text-sm leading-relaxed ${message.deleted ? "italic opacity-70" : ""}`}>{message.text || (message.media ? "" : copy.removed)}</p>
                        <div className={`mt-1 flex items-center gap-2 text-[10px] ${message.isMine ? "justify-end text-white/65" : "text-ink/45"}`}><time dateTime={message.createdAt}>{formatTime(message.createdAt, lang)}</time>{message.isMine && <span>{message.readAt ? copy.seen : message.deliveredAt ? copy.delivered : copy.sent}</span>}{message.editedAt && !message.deleted && <span>· {copy.edited}</span>}</div>
                        {!message.deleted && <div className="relative mt-1 flex flex-wrap items-center gap-1">
                          {(message.reactions || []).map((reaction) => <button key={reaction.emoji} type="button" onClick={() => reactToMessage(message.id, reaction.emoji)} aria-label={`${reaction.emoji} ${reaction.count}`} className={`rounded-full border px-1.5 py-0.5 text-[11px] ${reaction.mine ? "border-maroon-300 bg-maroon-50 text-maroon-800" : "border-ink/10 bg-surface/70 text-ink"}`}>{reaction.emoji} {reaction.count}</button>)}
                          <button type="button" onClick={() => setReactionFor((current) => current === message.id ? "" : message.id)} aria-label={bn ? "প্রতিক্রিয়া দিন" : "Add reaction"} title={bn ? "প্রতিক্রিয়া দিন" : "Add reaction"} className="rounded-full border border-ink/10 bg-surface/70 px-1.5 py-0.5 text-[11px] text-ink/70 hover:border-maroon-300">☺</button>
                          {reactionFor === message.id && <div className="absolute bottom-full left-0 z-20 mb-2 flex gap-0.5 rounded-full border border-ink/10 bg-surface p-1.5 shadow-xl">{EMOJIS.map((emoji) => <button key={emoji} type="button" onClick={() => { setReactionFor(""); reactToMessage(message.id, emoji); }} className="rounded-full p-1.5 text-base hover:scale-110 hover:bg-muted" aria-label={`${bn ? "প্রতিক্রিয়া" : "React"} ${emoji}`}>{emoji}</button>)}</div>}
                        </div>}
                      </>}
                    </div>
                    {message.isMine && !message.deleted && <div className="relative mb-1">
                      <button type="button" aria-label={bn ? "মেসেজ অপশন" : "Message options"} aria-expanded={menuMessageId === message.id} onClick={() => setMenuMessageId((current) => current === message.id ? "" : message.id)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ink/10 bg-surface text-sm text-ink/50 shadow-sm hover:text-ink">···</button>
                      {menuMessageId === message.id && <div className="absolute bottom-10 right-0 z-30 min-w-32 overflow-hidden rounded-xl border border-ink/10 bg-surface p-1 shadow-xl">
                        {message.text && !peerStatus.blockedByMe && !peerStatus.blockedYou && <button type="button" onClick={() => { setEditingId(message.id); setEditText(message.text); setMenuMessageId(""); }} className="block w-full rounded-lg px-3 py-2 text-left text-xs font-semibold text-ink hover:bg-muted">{copy.edit}</button>}
                        <button type="button" onClick={() => { setMenuMessageId(""); removeMessage(message.id); }} className="block w-full rounded-lg px-3 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-500/10">{copy.remove}</button>
                      </div>}
                    </div>}
                  </div>
                </div>;
              })}
              {activeConversation?.typing && <p className="ml-9 mt-1 text-xs font-medium text-emerald-700">{peer.name} {copy.typing}</p>}
            </div>

            {peerStatus.blockedByMe ? <div className="border-t border-ink/10 bg-surface p-4 sm:px-5">
              {error && <p role="alert" className="mb-3 rounded-xl bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-600">{error}</p>}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3">
                <p className="text-sm text-ink/75">{copy.blockedByMe}</p>
                <button type="button" disabled={blockBusy} onClick={() => toggleBlock(activeId)} className="rounded-full bg-maroon-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{blockBusy ? "…" : copy.unblock}</button>
              </div>
            </div> : peerStatus.blockedYou ? <div className="border-t border-ink/10 bg-surface p-4 sm:px-5"><p role="status" className="rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-ink/75">{copy.blockedYou}</p></div> : <div className="relative border-t border-ink/10 bg-surface p-3 sm:px-5 sm:py-4">
              {file && <div className="mb-3 flex items-center gap-3 rounded-xl bg-muted p-2.5"><span className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-black/5 text-xl">{attachmentKind(file) === "video" ? <video src={preview} className="h-full w-full object-cover" /> : attachmentKind(file) === "image" ? <img src={preview} alt="" className="h-full w-full object-cover" /> : "📄"}</span><span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink">{file.name}</span><button type="button" onClick={() => setFile(null)} className="rounded-full px-2 py-1 text-sm text-ink/55 hover:bg-surface">×</button></div>}
              {error && <p role="alert" aria-live="polite" className="mb-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-600">{error}</p>}
              <form onSubmit={send} className="flex items-end gap-2">
                <input ref={fileRef} type="file" accept="image/*,video/mp4,video/webm,video/quicktime" className="sr-only" onChange={chooseFile} />
                <input ref={documentRef} type="file" accept=".pdf,.txt,.doc,.docx,.xls,.xlsx,.ppt,.pptx" className="sr-only" onChange={chooseFile} />
                <div className="relative shrink-0">
                  <button type="button" disabled={busy} aria-expanded={attachmentOpen} aria-haspopup="menu" onClick={() => setAttachmentOpen((open) => !open)} aria-label={copy.attach} title={copy.attach} className={`flex h-11 w-11 items-center justify-center rounded-full border transition disabled:opacity-40 ${attachmentOpen ? "border-maroon-300 bg-maroon-50 text-maroon-700" : "border-ink/10 text-maroon-700 hover:bg-maroon-50"}`}>
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="m20.5 11.5-8.1 8.1a5 5 0 0 1-7.1-7.1l8.5-8.5a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-2.8-2.8l7.8-7.8" /></svg>
                  </button>
                  {attachmentOpen && <div role="menu" className="absolute bottom-14 left-0 z-30 min-w-48 overflow-hidden rounded-2xl border border-ink/10 bg-surface p-1.5 shadow-xl">
                    <button type="button" role="menuitem" onClick={() => { setAttachmentOpen(false); fileRef.current?.click(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-muted"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/10 text-base text-sky-600">▧</span>{copy.photoVideo}</button>
                    <button type="button" role="menuitem" onClick={() => { setAttachmentOpen(false); documentRef.current?.click(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-muted"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-base text-amber-600">▤</span>{copy.document}</button>
                  </div>}
                </div>
                <div className="relative min-w-0 flex-1">
                  <textarea value={text} onChange={(event) => updateDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(); } }} rows={1} maxLength={4000} aria-label={copy.messagePlaceholder} placeholder={copy.messagePlaceholder} className="max-h-32 min-h-11 w-full resize-y rounded-2xl border border-transparent bg-muted px-4 py-3 pr-12 text-sm leading-relaxed text-ink outline-none placeholder:text-ink/50 focus:border-maroon-200 focus:ring-2 focus:ring-maroon-200/50" />
                  <button type="button" onClick={() => setEmojiOpen((open) => !open)} aria-label={bn ? "ইমোজি" : "Emoji"} className="absolute right-2 top-1.5 flex h-7 w-7 items-center justify-center rounded-full text-lg hover:bg-surface">☺</button>
                  {emojiOpen && <div className="absolute bottom-12 right-0 z-10 flex gap-1 rounded-2xl border border-ink/10 bg-surface p-2 shadow-lg">{EMOJIS.map((emoji) => <button key={emoji} type="button" onClick={() => { setText((current) => `${current}${emoji}`); setEmojiOpen(false); }} className="rounded-lg p-1.5 text-lg hover:bg-muted">{emoji}</button>)}</div>}
                </div>
                <button type="submit" disabled={busy || (!text.trim() && !file)} className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-maroon-700 px-4 text-sm font-bold text-white transition hover:bg-maroon-900 disabled:cursor-not-allowed disabled:opacity-45"><span>{busy ? (bn ? "পাঠানো হচ্ছে…" : "Sending…") : copy.send}</span>{!busy && <span aria-hidden="true">➤</span>}</button>
              </form>
              <p className="mt-2 pl-14 text-[10px] text-ink/40">{bn ? "Enter দিয়ে পাঠান · নতুন লাইনের জন্য Shift + Enter" : "Enter to send · Shift + Enter for a new line"}</p>
            </div>}
          </> : <div className="flex flex-1 flex-col items-center justify-center px-6 text-center"><div className="flex h-20 w-20 items-center justify-center rounded-full bg-maroon-50 text-4xl text-maroon-700">✉</div><h2 className="mt-5 text-xl font-bold text-ink">{copy.pickFriend}</h2><p className="mt-2 max-w-sm text-sm text-ink/55">{copy.noFriends}</p></div>}
        </div>
      </div>
      {!activeId && error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}
    </section>
  );
}
