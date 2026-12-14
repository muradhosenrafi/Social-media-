"use client";

import { useEffect, useState } from "react";
import { Button, Chip } from "@/shared/components/ui";
import {
  ACTION_LABELS,
  EMPTY_MESSAGES,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
} from "../constants";
import { formatBanglaCurrency, toBanglaNumber } from "../utils";
import EmptyState from "./EmptyState";
import PostSkeleton from "./PostSkeleton";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/$/, "");

const resolveAvatar = (person) => {
  const raw =
    person?.avatar ||
    person?.avatarUrl ||
    person?.profileImage ||
    person?.profilePic ||
    person?.photoUrl ||
    person?.image ||
    person?.picture ||
    "";
  if (!raw) return "";
  if (raw.startsWith("http") || raw.startsWith("data:")) return raw;
  return `${API_URL}${raw.startsWith("/") ? "" : "/"}${raw}`;
};

export default function PaymentList({
  role,
  currentUserId = "",
  currentUserName = "",
  balance = 0,
  payments = [],
  confirmedPosts = [],
  loading,
  error,
  hasMore,
  loadingMore,
  onLoadMore,
}) {
  const [activeModal, setActiveModal] = useState(null); // { type: "breakdown" | "client_complete" | "partner_complete", item }
  const [coupon, setCoupon] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionMsg, setActionMsg] = useState("");
  const [currentBalance, setCurrentBalance] = useState(balance);

  useEffect(() => {
    setCurrentBalance(balance);
  }, [balance]);

  if (loading) return <PostSkeleton count={3} />;

  if (error) {
    return (
      <p
        role="alert"
        className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-700"
      >
        {error}
      </p>
    );
  }

  const paymentItems = payments.map((item) => {
    const counterpart = role === "partner" ? item.payer : item.partner;
    return {
      id: item.id,
      name: counterpart?.name || (role === "partner" ? "Client" : "Partner"),
      avatar: resolveAvatar(counterpart),
      amount: item.amount ?? item.partnerAmount ?? 0,
      status: item.status || "pending",
      subtext: `${PAYMENT_METHOD_LABELS[item.method] || item.method} · ${new Date(item.createdAt).toLocaleString("bn-BD")}`,
    };
  });

  const confirmedItems = confirmedPosts
    .map((post) => {
      const counterpart =
        role === "partner"
          ? post.client || post.confirmedBy || post.acceptedBy || post.requester || post.author || {}
          : post.partner || post.confirmedBy || post.acceptedBy || post.author || {};
      const personId = counterpart.id || counterpart._id || counterpart.userId || "";
      const personName = counterpart.name || post.authorName || "User";
      return {
        id: `conf-${post.id}`,
        postId: post.id,
        personId,
        name: personName,
        avatar: resolveAvatar(counterpart),
        amount: post.amount ?? post.price ?? post.budget ?? 0,
        status: post.paymentStatus || post.status || (role === "partner" ? "pending" : "confirm"),
        subtext: post.title || "কনফার্ম রিকোয়েস্ট",
        details: [post.location, post.description].filter(Boolean).join(" · "),
      };
    })
    .filter((item) => {
      if (currentUserId && item.personId && String(item.personId) === String(currentUserId)) {
        return false;
      }
      if (currentUserName && item.name === currentUserName) {
        return false;
      }
      return !payments.some((p) => p.postId === item.postId || p.bookingReference === item.postId);
    });

  const allItems = [...paymentItems, ...confirmedItems];

  return (
    <div className="space-y-4">
      {/* Glossy Total Balance Card */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/70 bg-gradient-to-r from-maroon-700/90 via-pink-700/85 to-purple-800/90 px-5 py-4 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_10px_28px_rgba(131,24,67,0.22)] backdrop-blur-md">
        <span className="text-sm font-semibold tracking-wide text-white/90">
          মোট ব্যালেন্স (Total balance)
        </span>
        <span className="text-xl font-bold tracking-tight text-white drop-shadow-sm">
          {formatBanglaCurrency(currentBalance)}
        </span>
      </div>

      {allItems.length === 0 ? (
        <EmptyState title={EMPTY_MESSAGES.pay.title} description={EMPTY_MESSAGES.pay.desc} />
      ) : (
        <div className="space-y-3">
          {allItems.map((item) => {
            const isPartner = role === "partner";
            const normalizedStatus = String(item.status || "").toLowerCase();

            let statusLabel = "pending";
            let buttonClass =
              "border-emerald-300/60 bg-gradient-to-b from-emerald-500 to-emerald-700 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_6px_16px_rgba(16,185,129,0.3)]";

            if (isPartner) {
              if (normalizedStatus === "hold" || normalizedStatus === "on_hold") {
                statusLabel = "hold";
                buttonClass =
                  "border-ink/10 bg-ink/10 text-ink/45 shadow-none cursor-default";
              } else {
                statusLabel = "pending";
                buttonClass =
                  "border-red-300/60 bg-gradient-to-b from-red-500 to-rose-600 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_6px_16px_rgba(239,68,68,0.3)]";
              }
            } else {
              statusLabel = normalizedStatus === "held" ? "pending" : "confirm";
            }

            return (
              <article
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/80 bg-gradient-to-r from-white/95 via-pink-50/75 to-white/95 p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_8px_24px_rgba(131,24,67,0.08)] backdrop-blur-md transition hover:-translate-y-0.5 hover:shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_12px_28px_rgba(131,24,67,0.14)]"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  {item.avatar ? (
                    <img
                      src={item.avatar}
                      alt={item.name}
                      className="h-11 w-11 shrink-0 rounded-full border-2 border-white object-cover shadow-md"
                    />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-pink-500 to-maroon-700 text-sm font-bold text-white shadow-md">
                      {item.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{item.name}</p>
                    <p className="text-xs font-semibold text-pink-700">
                      amount : {formatBanglaCurrency(item.amount)}
                    </p>
                    {item.subtext && (
                      <p className="truncate text-[11px] font-medium text-slate-700">{item.subtext}</p>
                    )}
                    {item.details && (
                      <p className="truncate text-[11px] text-slate-500">{item.details}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActionMsg("");
                      if (isPartner) {
                        setActiveModal({ type: "partner_complete", item });
                      } else if (statusLabel === "confirm") {
                        setActiveModal({ type: "breakdown", item });
                      } else {
                        setActiveModal({ type: "client_complete", item });
                      }
                    }}
                    className={`min-w-[100px] rounded-full border px-5 py-1.5 text-xs font-bold capitalize transition ${buttonClass}`}
                  >
                    {statusLabel}
                  </button>
                  {!isPartner && statusLabel === "confirm" && (
                    <button
                      type="button"
                      onClick={() => setActiveModal(null)}
                      className="rounded-full border border-ink/15 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-ink/70 hover:bg-red-50 hover:text-red-600"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {hasMore && (
        <div className="pt-2 text-center">
          <Button variant="outlineMaroon" size="sm" disabled={loadingMore} onClick={onLoadMore}>
            {loadingMore ? ACTION_LABELS.loading : ACTION_LABELS.loadMore}
          </Button>
        </div>
      )}

      {/* Glossy Popups */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl border border-white/60 bg-gradient-to-b from-white via-pink-50/90 to-white p-6 text-ink shadow-[0_24px_60px_rgba(0,0,0,0.35)]">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="absolute right-4 top-4 rounded-full bg-ink/10 px-2.5 py-1 text-xs font-bold text-ink/70 hover:bg-ink/20"
            >
              ✕
            </button>

            {activeModal.type === "breakdown" && (() => {
              const amt = Number(activeModal.item.amount || 0);
              const discount = coupon.trim().toUpperCase() === "DATENEXA10" ? Math.round(amt * 0.1) : 0;
              const commission = Math.round((amt - discount) * 0.1);
              const totalPay = Math.max(0, amt - discount + commission);
              return (
                <div className="space-y-4">
                  <div className="text-center">
                    <p className="text-xs font-bold uppercase tracking-widest text-pink-600">DateNexa</p>
                    <h3 className="mt-1 text-lg font-bold text-ink">Confirm Payment</h3>
                    <p className="text-xs text-ink/60">Total balance: {formatBanglaCurrency(balance)}</p>
                  </div>
                  <div className="space-y-2 rounded-2xl border border-ink/10 bg-white/80 p-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-ink/70">Amount</span>
                      <span className="font-semibold">{formatBanglaCurrency(amt)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink/70">Discount</span>
                      <span className="font-semibold text-emerald-600">-{formatBanglaCurrency(discount)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-ink/70">Coupon</span>
                      <input
                        type="text"
                        value={coupon}
                        onChange={(e) => setCoupon(e.target.value)}
                        placeholder="Optional code"
                        className="w-32 rounded-lg border border-ink/15 px-2.5 py-1 text-xs"
                      />
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink/70">Commission (10%)</span>
                      <span className="font-semibold">{formatBanglaCurrency(commission)}</span>
                    </div>
                    <div className="flex justify-between border-t border-ink/10 pt-2 text-base font-bold text-maroon-700">
                      <span>Total payment</span>
                      <span>{formatBanglaCurrency(totalPay)}</span>
                    </div>
                  </div>
                  {actionMsg && <p className="text-center text-xs font-semibold text-emerald-700">{actionMsg}</p>}
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={async () => {
                      setActionBusy(true);
                      try {
                        const res = await fetch(`${API_URL}/api/dating/payments/confirm`, {
                          method: "POST",
                          credentials: "include",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            postId: activeModal.item.postId || activeModal.item.id,
                            partnerId: activeModal.item.personId || null,
                            amount: totalPay,
                            discount,
                          }),
                        });
                        const data = await res.json().catch(() => ({}));
                        if (!res.ok || data.success === false) throw new Error(data.message || "Failed");
                        setCurrentBalance((prev) => Math.max(0, Number(prev || 0) - totalPay));
                        setActionMsg("পেমেন্ট সফলভাবে হোল্ড করা হয়েছে।");
                        setTimeout(() => setActiveModal(null), 900);
                      } catch (err) {
                        setActionMsg(err.message || "পেমেন্ট করা যায়নি।");
                      } finally {
                        setActionBusy(false);
                      }
                    }}
                    className="w-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-700 py-2.5 text-sm font-bold text-white shadow-lg"
                  >
                    {actionBusy ? "Processing..." : "Confirm Payment"}
                  </button>
                </div>
              );
            })()}

            {activeModal.type === "client_complete" && (
              <div className="space-y-4 text-center">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="rounded-full p-1.5 text-lg font-bold text-ink/70 hover:bg-ink/10"
                  >
                    ←
                  </button>
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg text-pink-600">💗</span>
                    <span className="text-base font-extrabold tracking-tight text-ink">
                      Date<span className="text-pink-600">Nexa</span>
                    </span>
                  </div>
                  <span className="w-7" />
                </div>

                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100/90 text-3xl shadow-inner">
                  🛡️
                </div>
                <h3 className="text-xl font-extrabold text-ink">Confirm Date Completion</h3>

                <div className="rounded-2xl border border-amber-300/80 bg-amber-50/90 p-4 text-left text-xs text-amber-950 shadow-sm">
                  <div className="flex items-center gap-2 font-bold text-amber-800">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-[11px] text-white">!</span>
                    <span>Important Safety Notice</span>
                  </div>
                  <p className="mt-2 leading-relaxed text-ink/80">
                    Please do not confirm until you have personally met your Partner and your scheduled date has been completed. If you experience any problem, feel unsafe, or your Partner does not show up, do not confirm. Contact DateNexa Support for assistance. Only confirm when the date is fully completed and you are satisfied with the service.
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2 text-xs text-ink/70">
                  <span>🎧</span>
                  <span>|</span>
                  <span>
                    Need help?{" "}
                    <a href="/report-problem" className="font-bold text-emerald-600 hover:underline">
                      Contact Support.
                    </a>
                  </span>
                </div>

                {actionMsg && <p className="text-xs font-semibold text-emerald-700">{actionMsg}</p>}
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={async () => {
                    setActionBusy(true);
                    try {
                      const res = await fetch(`${API_URL}/api/dating/payments/${activeModal.item.id}/confirm-completion`, {
                        method: "POST",
                        credentials: "include",
                      });
                      const data = await res.json().catch(() => ({}));
                      if (!res.ok || data.success === false) throw new Error(data.message || "Failed");
                      setActionMsg("কনফার্মেশন সম্পন্ন হয়েছে!");
                      setTimeout(() => setActiveModal(null), 900);
                    } catch (err) {
                      setActionMsg(err.message || "কনফার্ম করা যায়নি।");
                    } finally {
                      setActionBusy(false);
                    }
                  }}
                  className="w-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(16,185,129,0.35)] transition hover:brightness-105"
                >
                  {actionBusy ? "Confirming..." : "Confirm Date Completion"}
                </button>
                <p className="text-[11px] leading-snug text-ink/55">
                  Only confirm after your date is complete.
                  <br />
                  This is a date-completion confirmation screen, not a payment screen.
                </p>
              </div>
            )}

            {activeModal.type === "partner_complete" && (
              <div className="space-y-3.5">
                <div className="text-center">
                  <div className="inline-flex items-center gap-2">
                    <span className="text-2xl text-pink-600">💗</span>
                    <div className="text-left">
                      <p className="text-lg font-extrabold leading-none text-ink">
                        Date<span className="text-pink-600">Nexa</span>
                      </p>
                      <p className="text-[10px] italic text-ink/60">Together in Every Moment ❤️</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="flex items-center gap-2.5 rounded-2xl border border-purple-200 bg-purple-50/90 p-3 shadow-sm">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-600 text-base text-white">
                      👛
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-ink/80">Balance Hold 🔒</p>
                      <p className="text-base font-extrabold text-ink">{formatBanglaCurrency(activeModal.item.amount)}</p>
                      <p className="text-[10px] text-ink/55">(For this booking)</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-2xl border border-pink-200 bg-pink-50/90 p-3 shadow-sm">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pink-600 text-sm font-bold text-white">
                      i
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-ink/80">Your Balance</p>
                      <p className="text-base font-extrabold text-ink">{formatBanglaCurrency(balance)}</p>
                      <p className="text-[10px] text-ink/55">Available Balance</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-2xl border border-pink-200 bg-pink-50/80 p-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-pink-600 text-xs font-bold text-white">
                    !
                  </span>
                  <div className="text-xs">
                    <p className="font-bold text-pink-700">Confirm Both Sides to Get Payment!</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-ink/75">
                      Please confirm the dating completion with your Client. Both of you must confirm{" "}
                      <span className="font-bold text-pink-700">together</span>. Until then, the payment will remain on hold.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 rounded-2xl border border-blue-200 bg-blue-50/70 p-2.5 text-left">
                    <p className="text-xs font-bold text-blue-900">1. Client Confirmation</p>
                    <p className="mt-0.5 text-[10px] text-ink/65">Your client must confirm the date completion.</p>
                  </div>
                  <span className="text-lg font-bold text-pink-500">+</span>
                  <div className="flex-1 rounded-2xl border border-purple-200 bg-purple-50/70 p-2.5 text-left">
                    <p className="text-xs font-bold text-purple-900">2. Partner Confirmation</p>
                    <p className="mt-0.5 text-[10px] text-ink/65">You must also confirm the date completion.</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-300/80 bg-amber-50/90 p-3 text-[11px] text-amber-950">
                  <ul className="list-disc space-y-1 pl-4">
                    <li>If the date is completed but you forget to confirm, please contact our support team.</li>
                    <li>Before confirming, please verify your ID. If ID verification is not completed, we may not be able to release the payment.</li>
                  </ul>
                </div>

                <p className="text-center text-[11px] font-semibold text-ink/70">
                  🛡️ DateNexa - A trusted platform for your safe and happy dating experience ❤️
                </p>

                {actionMsg && <p className="text-center text-xs font-semibold text-emerald-700">{actionMsg}</p>}
                <div className="flex items-center gap-2.5">
                  <a
                    href="/report-problem"
                    className="flex items-center justify-center gap-1.5 rounded-full border border-purple-300 bg-white px-4 py-2.5 text-xs font-bold text-purple-900 hover:bg-purple-50"
                  >
                    🎧 Contact Support
                  </a>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={async () => {
                      setActionBusy(true);
                      try {
                        const res = await fetch(`${API_URL}/api/dating/payments/${activeModal.item.id}/confirm-completion`, {
                          method: "POST",
                          credentials: "include",
                        });
                        const data = await res.json().catch(() => ({}));
                        if (!res.ok || data.success === false) throw new Error(data.message || "Failed");
                        setActionMsg("পার্টনার কনফার্মেশন সম্পন্ন হয়েছে!");
                        setTimeout(() => setActiveModal(null), 900);
                      } catch (err) {
                        setActionMsg(err.message || "কনফার্ম করা যায়নি।");
                      } finally {
                        setActionBusy(false);
                      }
                    }}
                    className="flex-1 rounded-full bg-gradient-to-r from-pink-500 to-rose-600 py-2.5 text-xs font-bold text-white shadow-[0_8px_20px_rgba(236,72,153,0.35)] transition hover:brightness-105"
                  >
                    {actionBusy ? "Confirming..." : "✓ I Confirm Both Sides & Complete Date"}
                  </button>
                </div>

                <p className="rounded-full bg-pink-100/80 py-1 text-center text-[10px] font-semibold text-pink-800">
                  ❤️ DateNexa - Your Happiness, Our Priority ❤️
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
