"use client";

import { useCallback, useEffect, useState } from "react";
import { CoinIcon } from "@/components/ui/Icons";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/$/, "");
const METHODS = [
  { id: "bkash", label: "bKash" },
  { id: "nagad", label: "Nagad" },
  { id: "bank", label: "Bank transfer" },
];

async function api(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, { credentials: "include", cache: "no-store", ...options, headers: { "Content-Type": "application/json", ...options.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) throw new Error(data.message || "Could not load wallet details.");
  return data;
}

export default function PaymentPanel() {
  const { t } = useLanguage();
  const [wallet, setWallet] = useState(null);
  const [topUps, setTopUps] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [accountType, setAccountType] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState("bkash");
  const [instructions, setInstructions] = useState(null);
  const [instructionsError, setInstructionsError] = useState("");
  const [copied, setCopied] = useState(false);
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [amountInput, setAmountInput] = useState("");
  const [senderNumber, setSenderNumber] = useState("");
  const [transactionReference, setTransactionReference] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawDestination, setWithdrawDestination] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [branch, setBranch] = useState("");
  const [routingNumber, setRoutingNumber] = useState("");

  const load = useCallback(async () => {
    try {
      const session = await api("/api/auth/me");
      const type = session.user?.accountType || "client";
      setAccountType(type);
      const data = await api("/api/wallet");
      setWallet(data.wallet);
      setTopUps(data.topUps || []);
      setWithdrawals(data.withdrawals || []);
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (accountType !== "client") { setInstructions(null); return; }
    let active = true;
    setInstructions(null); setInstructionsError(""); setCopied(false);
    api(`/api/wallet/instructions?method=${method}`)
      .then((data) => { if (active) setInstructions(data); })
      .catch((requestError) => { if (active) setInstructionsError(requestError.message); });
    return () => { active = false; };
  }, [accountType, method]);

  const amount = (paisa) => (Number(paisa || 0) / 100).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pendingWithdrawalPaisa = withdrawals.filter((item) => ["PENDING", "APPROVED"].includes(item.status)).reduce((total, item) => total + Number(item.amountPaisa || 0), 0);
  const otherHeldPaisa = Math.max(0, Number(wallet?.heldPaisa || 0) - pendingWithdrawalPaisa);
  const copy = async (value) => {
    try { await navigator.clipboard.writeText(value); setCopied(true); }
    catch { setInstructionsError("Could not copy automatically. Select the account details and copy them."); }
  };

  const submitWalletTopUp = async (event) => {
    event.preventDefault();
    const value = Number(amountInput);
    if (!Number.isFinite(value) || value < 1 || value > 1000000 || !/^\d+(?:\.\d{1,2})?$/.test(amountInput.trim())) {
      setInstructionsError("Enter an amount from ৳1 to ৳1,000,000 with up to two decimal places.");
      return;
    }
    setSubmitting(true); setInstructionsError("");
    try {
      await api("/api/wallet/topups", { method: "POST", headers: { "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify({ amountPaisa: Math.round(value * 100), method, senderNumber: senderNumber.trim(), transactionReference: transactionReference.trim() }) });
      setNotice("Transfer details sent. Admin will review the payment and add the verified amount to your wallet.");
      setTopUpOpen(false); setAmountInput(""); setSenderNumber(""); setTransactionReference("");
      await load();
    } catch (requestError) { setInstructionsError(requestError.message); }
    finally { setSubmitting(false); }
  };

  const submitWithdrawal = async (event) => {
    event.preventDefault();
    const value = Number(amountInput);
    if (!Number.isFinite(value) || value < 1 || value > 1000000 || !/^\d+(?:\.\d{1,2})?$/.test(amountInput.trim())) {
      setInstructionsError("Enter an amount from ৳1 to ৳1,000,000 with up to two decimal places.");
      return;
    }
    setSubmitting(true); setInstructionsError("");
    try {
      await api("/api/wallet/withdrawals", { method: "POST", headers: { "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify({ amountPaisa: Math.round(value * 100), method, destination: withdrawDestination.trim(), bankName, accountName, branch, routingNumber }) });
      setNotice("Withdrawal request submitted. The amount is reserved while Admin reviews it. Admin will send the manual payout within 5 minutes; contact support if it has not arrived.");
      setWithdrawOpen(false); setAmountInput(""); setWithdrawDestination(""); setBankName(""); setAccountName(""); setBranch(""); setRoutingNumber("");
      await load();
    } catch (requestError) { setInstructionsError(requestError.message); }
    finally { setSubmitting(false); }
  };

  return <div className="space-y-6">
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {notice && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
    {accountType && <section className="grid gap-3 sm:grid-cols-3"><div className="flex items-center gap-4 rounded-2xl bg-maroon-900 p-5 text-white"><CoinIcon className="h-9 w-9 shrink-0" /><div><p className="text-xs text-white/70">Available to {accountType === "partner" ? "withdraw" : "use"}</p><p className="text-2xl font-bold">{loading ? "…" : `${amount(wallet?.availablePaisa)} ৳`}</p></div></div><div className="rounded-2xl bg-amber-100 p-5 text-amber-950"><p className="text-xs font-semibold">Held outside withdrawal requests</p><p className="mt-1 text-2xl font-bold">{loading ? "…" : `${amount(otherHeldPaisa)} ৳`}</p><p className="mt-1 text-xs">Unavailable until its payment is completed or reviewed</p></div>{accountType === "partner" && <div className="rounded-2xl bg-pink-100 p-5 text-pink-950"><p className="text-xs font-semibold">Withdrawal awaiting payout</p><p className="mt-1 text-2xl font-bold">{loading ? "…" : `${amount(pendingWithdrawalPaisa)} ৳`}</p><p className="mt-1 text-xs">Admin sends manually and records the transfer</p></div>}</section>}
    {!!accountType && <section className="space-y-4 rounded-2xl border border-ink/10 bg-surface p-5">
      <div><h2 className="text-lg font-bold">Payment methods</h2><p className="mt-1 text-sm text-ink/70">{accountType === "client" ? "Add money to your wallet with bKash, Nagad, or bank transfer. Admin verifies each transfer." : "Choose how you want to receive a manual withdrawal from your available wallet balance."}</p></div>
      <div className="grid gap-3 sm:grid-cols-3">{METHODS.map((item) => <button key={item.id} type="button" aria-pressed={method === item.id} onClick={() => setMethod(item.id)} className={`rounded-xl border p-4 text-left font-semibold transition ${method === item.id ? "border-pink-500 bg-pink-50 text-pink-800 ring-2 ring-pink-100" : "border-ink/10 bg-white text-ink"}`}>{item.label}</button>)}</div>
      {accountType === "client" && <div className="rounded-xl bg-white p-4">
        {instructionsError && <p role="alert" className="mb-2 text-sm text-red-700">{instructionsError}</p>}
        {!instructions && !instructionsError && <p className="text-sm text-ink/60">Loading receiving details…</p>}
        {instructions?.configured && instructions.receiverNumber && <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-ink/60">DateNexa receiving number</p><p className="mt-1 text-xl font-bold">{instructions.receiverNumber}</p></div><button type="button" onClick={() => copy(instructions.receiverNumber)} className="rounded-lg bg-pink-600 px-4 py-2 text-sm font-semibold text-white">{copied ? "Copied" : "Copy number"}</button></div>}
        {instructions?.configured && instructions.bank && <div className="grid gap-3 text-sm sm:grid-cols-2">{[["Bank", instructions.bank.bankName], ["Account name", instructions.bank.accountName], ["Account number", instructions.bank.accountNumber], ["Branch", instructions.bank.branch], ["Routing number", instructions.bank.routingNumber]].filter(([, value]) => value).map(([label, value]) => <div key={label}><p className="text-xs text-ink/60">{label}</p><p className="font-semibold">{value}</p></div>)}<button type="button" onClick={() => copy(instructions.bank.accountNumber)} className="w-fit rounded-lg bg-pink-600 px-4 py-2 text-sm font-semibold text-white">{copied ? "Copied" : "Copy account number"}</button></div>}
        {instructions && !instructions.configured && <p className="text-sm text-amber-800">{instructions.message || "Receiving details are not configured yet."}</p>}
      </div>}
      {accountType === "client" && <button type="button" onClick={() => { setTopUpOpen(true); setInstructionsError(""); }} className="rounded-xl bg-pink-600 px-5 py-3 text-sm font-semibold text-white">Add money to wallet</button>}
      {accountType === "partner" && <button type="button" onClick={() => { setWithdrawOpen(true); setInstructionsError(""); }} className="rounded-xl bg-pink-600 px-5 py-3 text-sm font-semibold text-white">Withdraw available balance</button>}
      <p className="text-xs leading-5 text-ink/65">{accountType === "client" ? "Admin manually verifies wallet top-ups. Booking hold remains disabled until a real payment provider is configured." : "Withdrawal requests reserve your balance until Admin rejects them or records the manual payout as sent."}</p>
    </section>}
    {accountType === "client" && <section className="rounded-2xl border border-ink/10 bg-surface p-5"><h2 className="font-semibold">{t("pay.recentTopUps")}</h2>{topUps.length === 0 ? <p className="mt-2 text-sm text-ink/60">{t("pay.noTopUps")}</p> : <ul className="mt-3 space-y-2 text-sm">{topUps.slice(0, 10).map((item) => <li key={item.id} className="flex flex-wrap justify-between gap-2 border-t border-ink/10 pt-2"><span>{item.bookingReference || "Wallet top-up"} · {item.method} · {item.transactionReference}</span><span className="capitalize">{item.status} · {amount(item.status === "approved" && item.verifiedAmountPaisa != null ? item.verifiedAmountPaisa : item.amountPaisa)} ৳{item.status === "approved" && item.verifiedAmountPaisa != null ? " credited" : " requested"}</span></li>)}</ul>}</section>}
    {accountType === "partner" && <section className="rounded-2xl border border-ink/10 bg-surface p-5"><h2 className="font-semibold">Recent withdrawals</h2>{withdrawals.length === 0 ? <p className="mt-2 text-sm text-ink/60">No withdrawal requests yet.</p> : <ul className="mt-3 space-y-2 text-sm">{withdrawals.slice(0, 10).map((item) => <li key={item.id} className="flex flex-wrap justify-between gap-2 border-t border-ink/10 pt-2"><span>{item.method} · {item.destinationMasked}</span><span>{amount(item.amountPaisa)} ৳ · {item.status}</span></li>)}</ul>}</section>}
    {withdrawOpen && accountType === "partner" && <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setWithdrawOpen(false); }}><section role="dialog" aria-modal="true" aria-labelledby="withdraw-title" className="my-auto w-full max-w-lg space-y-4 rounded-2xl bg-white p-5 shadow-2xl sm:p-6"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-pink-700">Partner withdrawal</p><h2 id="withdraw-title" className="mt-1 text-xl font-bold">Request a payout</h2><p className="mt-1 text-sm text-slate-600">Available: {amount(wallet?.availablePaisa)} ৳</p></div><button type="button" onClick={() => setWithdrawOpen(false)} aria-label="Close" className="rounded-lg px-3 py-1 text-2xl leading-none hover:bg-slate-100">×</button></div><label className="block text-sm font-semibold">Payout method<select value={method} onChange={(event) => setMethod(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3">{METHODS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label><form onSubmit={submitWithdrawal} className="space-y-3"><label className="block text-sm font-semibold">Withdrawal amount (BDT)<input required type="number" min="1" max={Math.max(1, (wallet?.availablePaisa || 0) / 100)} step="0.01" value={amountInput} onChange={(event) => setAmountInput(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3" /></label>{method === "bank" && <><label className="block text-sm font-semibold">Bank name<input required maxLength={100} value={bankName} onChange={(event) => setBankName(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3" /></label><label className="block text-sm font-semibold">Account holder name<input required maxLength={100} value={accountName} onChange={(event) => setAccountName(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3" /></label></>}<label className="block text-sm font-semibold">{method === "bank" ? "Bank account number" : `Your ${method === "bkash" ? "bKash" : "Nagad"} number`}<input required type="text" inputMode="numeric" maxLength={40} value={withdrawDestination} onChange={(event) => setWithdrawDestination(event.target.value)} placeholder={method === "bank" ? "Account number" : "01XXXXXXXXX"} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3" /></label>{method === "bank" && <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm font-semibold">Branch (optional)<input maxLength={100} value={branch} onChange={(event) => setBranch(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3" /></label><label className="block text-sm font-semibold">Routing number (optional)<input maxLength={40} value={routingNumber} onChange={(event) => setRoutingNumber(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3" /></label></div>}<p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-950">The amount is reserved from your available balance while Admin reviews your request. Admin sends the payout manually within 5 minutes. If it has not arrived, <a href="/report-problem" className="font-semibold underline">contact support</a>.</p>{instructionsError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{instructionsError}</p>}<button disabled={submitting || (wallet?.availablePaisa || 0) < 100} className="w-full rounded-xl bg-pink-600 px-4 py-3 font-semibold text-white disabled:opacity-50">{submitting ? "Submitting…" : "Submit withdrawal request"}</button></form></section></div>}
    {topUpOpen && accountType === "client" && <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setTopUpOpen(false); }}><section role="dialog" aria-modal="true" aria-labelledby="wallet-topup-title" className="my-auto w-full max-w-lg space-y-4 rounded-2xl bg-white p-5 shadow-2xl sm:p-6"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-pink-700">Manual wallet top-up</p><h2 id="wallet-topup-title" className="mt-1 text-xl font-bold">Send Money</h2></div><button type="button" onClick={() => setTopUpOpen(false)} aria-label="Close" className="rounded-lg px-3 py-1 text-2xl leading-none hover:bg-slate-100">×</button></div><label className="block text-sm font-semibold">Payment method<select value={method} onChange={(event) => setMethod(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3">{METHODS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label><div className="rounded-xl border border-pink-200 bg-pink-50 p-4">{instructions?.configured && instructions.receiverNumber ? <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-slate-600">DateNexa receiving number</p><p className="mt-1 text-xl font-bold">{instructions.receiverNumber}</p></div><button type="button" onClick={() => copy(instructions.receiverNumber)} className="rounded-lg bg-pink-600 px-3 py-2 text-sm font-semibold text-white">{copied ? "Copied" : "Copy number"}</button></div> : instructions?.configured && instructions.bank ? <div className="space-y-1 text-sm">{[["Bank", instructions.bank.bankName], ["Account name", instructions.bank.accountName], ["Account number", instructions.bank.accountNumber], ["Branch", instructions.bank.branch], ["Routing number", instructions.bank.routingNumber]].filter(([, value]) => value).map(([label, value]) => <p key={label}><span className="text-slate-600">{label}: </span><strong>{value}</strong></p>)}<button type="button" onClick={() => copy(instructions.bank.accountNumber)} className="mt-2 rounded-lg bg-pink-600 px-3 py-2 text-sm font-semibold text-white">{copied ? "Copied" : "Copy account number"}</button></div> : <p className="text-sm text-amber-800">{instructions?.message || "Loading receiving details…"}</p>}</div><p className="text-sm text-slate-700">Send the amount using the selected method, then enter the number/account you sent from and the transaction ID.</p><form onSubmit={submitWalletTopUp} className="space-y-3"><label className="block text-sm font-semibold">Amount (BDT)<input required type="number" min="1" max="1000000" step="0.01" value={amountInput} onChange={(event) => setAmountInput(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3" /></label><label className="block text-sm font-semibold">Your sender number or bank account<input required type="tel" inputMode="tel" maxLength={32} value={senderNumber} onChange={(event) => setSenderNumber(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3" placeholder="Number/account you sent from" /></label><label className="block text-sm font-semibold">Transaction ID / transfer reference<input required maxLength={160} value={transactionReference} onChange={(event) => setTransactionReference(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3" /></label><p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-950">Admin checks the transfer and manually credits your wallet. If it hasn’t appeared within 5 minutes after submission, <a href="/report-problem" className="font-semibold underline">contact support</a>.</p>{instructionsError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{instructionsError}</p>}<button disabled={submitting || !instructions?.configured} className="w-full rounded-xl bg-pink-600 px-4 py-3 font-semibold text-white disabled:opacity-50">{submitting ? "Submitting…" : "Submit top-up request"}</button></form></section></div>}
  </div>;
}
