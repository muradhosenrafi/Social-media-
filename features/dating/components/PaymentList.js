"use client";

import { useEffect, useState } from "react";
import { Button } from "@/shared/components/ui";
import { ACTION_LABELS, EMPTY_MESSAGES, PAYMENT_METHOD_LABELS } from "../constants";
import { datingApi } from "../services";
import { formatBanglaCurrency } from "../utils";
import EmptyState from "./EmptyState";
import PostSkeleton from "./PostSkeleton";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/$/, "");
const avatarUrl = (person) => {
  const value = person?.avatar || person?.profileImage || "";
  return !value || value.startsWith("http") || value.startsWith("data:") ? value : `${API_URL}${value.startsWith("/") ? "" : "/"}${value}`;
};
const requestKey = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export default function PaymentList({ role, currentUserId = "", balance = 0, payments = [], confirmedPosts = [], loading, error, hasMore, loadingMore, onLoadMore, onRefresh }) {
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [currentBalance, setCurrentBalance] = useState(balance);
  const [topUpMethod, setTopUpMethod] = useState("bkash");
  const [topUpInstructions, setTopUpInstructions] = useState(null);
  const [topUpSender, setTopUpSender] = useState("");
  const [topUpReference, setTopUpReference] = useState("");
  const [topUpAmount, setTopUpAmount] = useState("");
  const [topUpError, setTopUpError] = useState("");
  useEffect(() => setCurrentBalance(balance), [balance]);
  useEffect(() => {
    if (modal?.type !== "topup") return;
    let active = true;
    datingApi.fetchWalletInstructions(topUpMethod).then((value) => active && setTopUpInstructions(value)).catch((err) => active && setTopUpError(err.message));
    return () => { active = false; };
  }, [modal?.type, topUpMethod]);

  if (loading) return <PostSkeleton count={3} />;
  if (error) return <p role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</p>;

  const paidRequestIds = new Set(payments.map((payment) => payment.datingRequestId).filter(Boolean));
  const items = payments.map((payment) => ({
    ...payment,
    kind: "payment",
    name: role === "partner" ? payment.payer?.name : payment.partner?.name,
    avatar: role === "partner" ? payment.payer?.avatar : payment.partner?.avatar,
    amount: payment.amount,
  }));
  for (const post of confirmedPosts) {
    const acceptedRequests = post.acceptedRequests?.length
      ? post.acceptedRequests
      : post.acceptedRequest ? [post.acceptedRequest] : [];
    for (const request of acceptedRequests) {
      const requestId = request.id;
      if (!requestId || paidRequestIds.has(requestId)) continue;
      const client = request.client || post.acceptedClient;
      const partner = request.partner || post.acceptedPartner;
      const counterpart = role === "partner" ? client : partner;
      if (currentUserId && counterpart?.id === currentUserId) continue;
      items.push({
        id: `accepted-${requestId}`, kind: "accepted", datingRequestId: requestId,
        postId: post.id, postTitle: post.title, amount: request.budget ?? post.budget ?? 0,
        name: counterpart?.name || (role === "partner" ? "Client" : "Partner"), avatar: counterpart?.avatar,
        status: "AWAITING_PAYMENT", client, partner, createdAt: request.createdAt || post.createdAt,
      });
    }
  }
  items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  const runAction = async (action) => {
    setBusy(true); setMessage("");
    try {
      const result = await action();
      setMessage(result.message || "আপডেট হয়েছে।");
      await onRefresh?.();
      if (typeof window !== "undefined") window.dispatchEvent(new Event("datenexa:wallet-updated"));
      setTimeout(() => { setModal(null); setMessage(""); }, 1100);
    } catch (err) { setMessage(err.message || "অনুরোধটি সম্পন্ন করা যায়নি।"); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/70 bg-gradient-to-r from-maroon-700/90 via-pink-700/85 to-purple-800/90 px-5 py-4 text-white shadow-lg">
        <span className="text-sm font-semibold">Available wallet balance</span>
        <span className="text-xl font-bold">{formatBanglaCurrency(currentBalance)}</span>
      </div>
      {items.length === 0 ? <EmptyState title={EMPTY_MESSAGES.pay.title} description={EMPTY_MESSAGES.pay.desc} /> : (
        <div className="space-y-3">
          {items.map((item) => {
            const status = String(item.status || "").toUpperCase();
            const isHeld = status === "HELD";
            const isReleased = status === "RELEASED";
            const isDisputed = status === "DISPUTED";
            const isRefundPending = status === "REFUND_PENDING";
            const isRefunded = status === "REFUNDED";
            const isClient = role === "client";
            const hasConfirmed = isClient ? Boolean(item.clientConfirmedAt) : Boolean(item.partnerConfirmedAt);
            const label = item.kind === "accepted" ? (isClient ? "Payment due" : "Waiting for client") : isRefunded ? "Refunded" : isRefundPending ? "Refund under review" : isReleased ? "Released" : isDisputed ? "Under review" : isHeld ? (hasConfirmed ? "Waiting for other" : "Payment held") : status;
            return (
              <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-pink-100 bg-gradient-to-r from-white via-pink-50/70 to-white p-4 shadow-sm">
                <div className="flex min-w-0 items-center gap-3">
                  {avatarUrl(item.avatar) ? <img src={avatarUrl(item.avatar)} alt="" className="h-12 w-12 shrink-0 rounded-full border-2 border-white object-cover shadow" /> : <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-pink-100 font-bold text-pink-700">{(item.name || "?").slice(0, 1)}</div>}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{item.name || "Member"}</p>
                    <p className="truncate text-xs font-semibold text-pink-700">{item.postTitle || "Accepted dating request"}</p>
                    <p className="text-xs text-slate-600">{formatBanglaCurrency(item.amount)} · {item.kind === "payment" ? (PAYMENT_METHOD_LABELS[item.method] || "DateNexa wallet") : "Awaiting client payment"}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {item.kind === "accepted" && isClient && <button type="button" onClick={() => { setMessage(""); setModal({ type: "pay", item }); }} className="rounded-full bg-gradient-to-r from-emerald-500 to-emerald-700 px-4 py-2 text-xs font-bold text-white shadow">Confirm payment</button>}
                  {item.kind === "accepted" && isClient && <button type="button" onClick={() => { setMessage(""); setModal({ type: "cancel", item }); }} className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700">Cancel request</button>}
                  {item.kind === "accepted" && !isClient && <span className="rounded-full bg-amber-100 px-4 py-2 text-xs font-bold text-amber-800">Waiting for client payment</span>}
                  {item.kind === "payment" && <span className={`rounded-full px-4 py-2 text-xs font-bold ${isRefunded || isReleased ? "bg-emerald-100 text-emerald-800" : isDisputed || isRefundPending ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>{label}</span>}
                  {item.kind === "payment" && <button type="button" onClick={() => { setMessage(""); setModal({ type: "details", item }); }} className="rounded-full border border-pink-200 bg-white px-4 py-2 text-xs font-bold text-pink-800">View details</button>}
                </div>
              </article>
            );
          })}
        </div>
      )}
      {hasMore && <div className="pt-2 text-center"><Button variant="outlineMaroon" size="sm" disabled={loadingMore} onClick={onLoadMore}>{loadingMore ? ACTION_LABELS.loading : ACTION_LABELS.loadMore}</Button></div>}
      {modal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
        <section className="relative w-full max-w-md rounded-3xl border border-white/70 bg-gradient-to-b from-white via-pink-50 to-white p-6 text-slate-900 shadow-2xl">
          <button type="button" onClick={() => setModal(null)} aria-label="Close" className="absolute right-4 top-4 rounded-full bg-slate-100 px-3 py-1 text-sm font-bold">×</button>
          <div className="text-center"><p className="text-xs font-bold uppercase tracking-[.2em] text-pink-700">💗 DateNexa</p><h2 className="mt-1 text-xl font-extrabold">{modal.type === "pay" ? "Confirm partner payment" : modal.type === "complete" ? "Confirm date completion" : modal.type === "details" ? "Payment & confirmation" : modal.type === "refund" ? "Request a refund" : modal.type === "cancel" ? "Cancel accepted request?" : "Add wallet balance"}</h2></div>
          <div className="my-5 flex items-center gap-3 rounded-2xl border border-pink-100 bg-white p-3">
            {avatarUrl(modal.item.avatar) ? <img src={avatarUrl(modal.item.avatar)} alt="" className="h-12 w-12 rounded-full object-cover" /> : <div className="flex h-12 w-12 items-center justify-center rounded-full bg-pink-100 font-bold text-pink-700">♥</div>}
            <div><p className="font-bold">{modal.item.name || "Member"}</p><p className="text-xs text-slate-600">{modal.item.postTitle || "Accepted request"}</p></div>
            <strong className="ml-auto text-pink-800">{formatBanglaCurrency(modal.item.amount)}</strong>
          </div>
          {modal.type === "pay" ? <>
            <p className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">Payment will be reserved from your DateNexa wallet. The partner receives the net amount only after both people confirm completion. Wallet top-ups require admin verification; no external payment gateway is connected.</p>
            {Number(currentBalance) < Number(modal.item.amount) && <div className="mt-3 space-y-2 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700"><p>Wallet balance is insufficient. Submit a manual transfer for Admin verification.</p><button type="button" onClick={() => { setTopUpError(""); setTopUpInstructions(null); setTopUpSender(""); setTopUpReference(""); setTopUpAmount(String(Math.max(100, Math.ceil((Number(modal.item.amount) - Number(currentBalance)) * 100)) / 100)); setModal({ type: "topup", item: modal.item }); }} className="rounded-full border border-pink-300 bg-white px-4 py-2 font-bold text-pink-800">Add wallet balance</button></div>}
            <button type="button" disabled={busy || Number(currentBalance) < Number(modal.item.amount)} onClick={() => runAction(async () => { const result = await datingApi.confirmPayment(modal.item.datingRequestId, requestKey()); setCurrentBalance((value) => Math.max(0, Number(value) - Number(result.payment?.amount || modal.item.amount))); return result; })} className="mt-4 w-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-700 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Processing…" : "Confirm & hold payment"}</button>
          </> : modal.type === "details" ? <>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-purple-200 bg-purple-50 p-3"><p className="text-[11px] font-bold text-purple-900">🔒 Balance on hold</p><p className="mt-1 text-lg font-extrabold">{formatBanglaCurrency(modal.item.amount)}</p></div>
              <div className="rounded-2xl border border-pink-200 bg-pink-50 p-3"><p className="text-[11px] font-bold text-pink-900">Your wallet balance</p><p className="mt-1 text-lg font-extrabold">{formatBanglaCurrency(currentBalance)}</p></div>
            </div>
            <div className="mt-3 rounded-2xl border border-pink-100 bg-white p-3">
              <p className="mb-2 text-xs font-bold text-slate-700">Both people must confirm completion</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-blue-50 p-2.5"><strong>1. Client</strong><p className="mt-1">{modal.item.clientConfirmedAt ? "✓ Confirmed" : "Waiting for confirmation"}</p></div>
                <div className="rounded-xl bg-purple-50 p-2.5"><strong>2. Partner</strong><p className="mt-1">{modal.item.partnerConfirmedAt ? "✓ Confirmed" : "Waiting for confirmation"}</p></div>
              </div>
            </div>
            <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950"><strong>⚠ Safety notice</strong><p className="mt-1">Only confirm after the agreed date or service is complete. If anything went wrong, keep the payment held and contact support.</p></div>
            {modal.item.status === "RELEASED" ? <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-center text-sm font-bold text-emerald-800">Both confirmed. Partner earnings were credited to the DateNexa wallet.</p> : modal.item.status === "REFUNDED" ? <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-center text-sm font-bold text-emerald-800">Refund approved. The amount was returned to the client DateNexa wallet.</p> : modal.item.status === "REFUND_PENDING" ? <p className="mt-3 rounded-xl bg-amber-50 p-3 text-center text-sm font-bold text-amber-900">Refund request is waiting for Admin review. Funds will not be settled while it is under review.</p> : modal.item.status === "DISPUTED" ? <p className="mt-3 rounded-xl bg-red-50 p-3 text-center text-sm font-bold text-red-800">Under Admin review. Funds remain held.</p> : <div className="mt-4 flex flex-wrap gap-2"><a href="/report-problem" className="rounded-full border border-purple-300 bg-white px-4 py-2 text-xs font-bold text-purple-800">Contact support</a>{modal.item.status === "HELD" && !(role === "client" ? modal.item.clientConfirmedAt : modal.item.partnerConfirmedAt) && <button type="button" onClick={() => { setMessage(""); setModal({ type: "complete", item: modal.item }); }} className="flex-1 rounded-full bg-gradient-to-r from-pink-500 to-rose-600 px-4 py-2 text-xs font-bold text-white">Continue to confirm completion</button>}{modal.item.status === "HELD" && <button type="button" disabled={busy} onClick={() => runAction(() => datingApi.reportPaymentIssue(modal.item.id, requestKey()))} className="rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-bold text-red-700">Report issue</button>}{["HELD", "RELEASED", "DISPUTED"].includes(modal.item.status) && <button type="button" onClick={() => { setRefundReason(""); setMessage(""); setModal({ type: "refund", item: modal.item }); }} className="rounded-full border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-700">Request refund</button>}</div>}
          </> : modal.type === "refund" ? <>
            <p className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">Explain what went wrong. The other participant and DateNexa Admin can review this request. If the payment was already released, approval requires enough available balance in the partner wallet.</p>
            <label className="mt-3 block text-xs font-semibold">Reason for refund<textarea value={refundReason} onChange={(event) => setRefundReason(event.target.value.slice(0, 1000))} rows={4} maxLength={1000} placeholder="Describe the problem (at least 10 characters)" className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3" /></label>
            <p className="mt-1 text-right text-[11px] text-slate-500">{refundReason.trim().length}/1000</p>
            <button type="button" disabled={busy || refundReason.trim().length < 10} onClick={() => runAction(() => datingApi.requestPaymentRefund(modal.item.id, refundReason.trim(), requestKey()))} className="mt-3 w-full rounded-full bg-gradient-to-r from-rose-500 to-pink-700 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Submitting…" : "Submit refund request"}</button>
          </> : modal.type === "complete" ? <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-3xl">🛡️</div>
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950"><strong>Important safety notice</strong><p className="mt-2">Please do not confirm until you have personally met your {role === "client" ? "Partner" : "Client"} and the agreed date or service has been completed. If you feel unsafe, the other person did not show up, or anything is unresolved, do not confirm. Contact DateNexa Support.</p></div>
            <a href="/report-problem" className="block text-center text-xs font-bold text-emerald-700">Need help? Contact Support</a>
            <button type="button" disabled={busy} onClick={() => runAction(() => datingApi.confirmCompletion(modal.item.id, requestKey()))} className="mt-2 w-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Saving…" : "I confirm date completion"}</button>
            <p className="text-center text-[11px] text-slate-500">Your confirmation alone will not release the held payment. The other person must also confirm.</p>
          </> : modal.type === "cancel" ? <>
            <p className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">You can cancel this accepted request only before payment. After payment, report an issue so the funds remain held for review.</p>
            <button type="button" disabled={busy} onClick={() => runAction(() => datingApi.cancelAcceptedRequest(modal.item.datingRequestId))} className="mt-4 w-full rounded-full bg-gradient-to-r from-slate-700 to-slate-900 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Cancelling…" : "Cancel request before payment"}</button>
          </> : <>
            <p className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">Send the amount shown below to DateNexa's configured receiver, then submit the real transaction reference. An admin must verify the transfer before your wallet is credited.</p>
            <label className="mt-3 block text-xs font-semibold">Transfer method<select value={topUpMethod} onChange={(event) => { setTopUpMethod(event.target.value); setTopUpInstructions(null); }} className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2.5"><option value="bkash">bKash</option><option value="nagad">Nagad</option><option value="bank">Bank</option></select></label>
            <div className="mt-3 rounded-xl border border-pink-100 bg-white p-3 text-sm"><p>Receiver: <strong>{topUpMethod === "bank" ? topUpInstructions?.bank?.accountNumber : topUpInstructions?.receiverNumber || "Loading…"}</strong></p><p className="mt-1 text-xs text-slate-600">{topUpInstructions?.instructions || "Use only transfer details configured by the site administrator."}</p>{topUpInstructions?.configured === false && <p className="mt-2 text-xs font-semibold text-red-700">This transfer method has not been configured. Contact site support.</p>}</div>
            <label className="mt-3 block text-xs font-semibold">Amount (BDT)<input type="number" min="1" step="0.01" value={topUpAmount} onChange={(event) => setTopUpAmount(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2.5" /></label>
            <label className="mt-3 block text-xs font-semibold">Your sender number<input value={topUpSender} onChange={(event) => setTopUpSender(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2.5" placeholder="01XXXXXXXXX" /></label>
            <label className="mt-3 block text-xs font-semibold">Transaction reference<input value={topUpReference} onChange={(event) => setTopUpReference(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2.5" /></label>
            {topUpError && <p role="alert" className="mt-2 text-xs font-semibold text-red-700">{topUpError}</p>}
            <button type="button" disabled={busy || topUpInstructions?.configured !== true} onClick={() => runAction(async () => { if (!topUpReference.trim()) throw new Error("Transaction reference দিন।"); const result = await datingApi.submitWalletTopUp({ amountPaisa: Math.round(Number(topUpAmount) * 100), method: topUpMethod, senderNumber: topUpSender.trim(), transactionReference: topUpReference.trim() }, requestKey()); return result; })} className="mt-4 w-full rounded-full bg-gradient-to-r from-pink-600 to-purple-700 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Submitting…" : topUpInstructions?.configured === true ? "Submit transfer for review" : "Transfer method unavailable"}</button>
          </>}
          {message && <p role="status" className="mt-3 text-center text-sm font-semibold text-emerald-700">{message}</p>}
        </section>
      </div>}
    </div>
  );
}
