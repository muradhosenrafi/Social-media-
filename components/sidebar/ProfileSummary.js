"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import { CoinIcon } from "@/components/ui/Icons";
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import { useRegisteredProfile } from "@/lib/registered-profile";
import { useVerification } from "@/lib/verification";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/$/, "");

export default function ProfileSummary({ user, initialProfile }) {
  const registeredProfile = useRegisteredProfile();
  const profile = initialProfile || registeredProfile;
  const verification = useVerification();
  const name = profile
    ? `${profile.firstName || ""} ${profile.lastName || ""}`.trim() || profile.username
    : "Loading profile…";
  const avatar = profile?.avatar || profile?.profileImage || null;
  const profileHref = profile?.username ? `/profile/${encodeURIComponent(profile.username)}` : "/profile";
  const verified = verification.status === "verified";
  const [balancePaisa, setBalancePaisa] = useState(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [balanceError, setBalanceError] = useState("");

  const refreshBalance = useCallback(async () => {
    setBalanceLoading(true);
    setBalanceError("");
    try {
      const response = await fetch(`${API_URL}/api/wallet`, { credentials: "include", cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success === false || !data.wallet) throw new Error(data.message || "Could not refresh wallet balance.");
      setBalancePaisa(Number(data.wallet.availablePaisa) || 0);
    } catch (error) {
      setBalanceError(error.message || "Could not refresh wallet balance.");
    } finally {
      setBalanceLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBalance();
    const onVisibilityChange = () => { if (document.visibilityState === "visible") refreshBalance(); };
    const onWalletUpdated = () => refreshBalance();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("datenexa:wallet-updated", onWalletUpdated);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("datenexa:wallet-updated", onWalletUpdated);
    };
  }, [refreshBalance]);

  const balance = balancePaisa === null ? "—" : (balancePaisa / 100).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div>
      <Link
        href={profileHref}
        className="flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon-200"
      >
        <Avatar size={38} tone="user" src={avatar} name={name} />
        <span className="flex items-center gap-1.5 text-[15px] font-semibold">
          {name}
          {verified && <VerifiedBadge />}
        </span>
      </Link>

      <span className="ml-3 mt-2 inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm font-semibold text-ink" title={balanceError || "Available wallet balance"}>
        <CoinIcon className="h-5 w-5" />
        {balanceLoading && balancePaisa === null ? "…" : `${balance} ৳`}
        <button type="button" onClick={refreshBalance} disabled={balanceLoading} aria-label="Refresh wallet balance" title={balanceError || "Refresh wallet balance"} className="ml-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-ink/65 transition hover:bg-white hover:text-pink-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 disabled:cursor-wait disabled:opacity-60">
          <svg aria-hidden="true" className={`h-4 w-4 ${balanceLoading ? "animate-spin" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 7v5h-5" /><path d="M4 17v-5h5" /><path d="M5.6 9A7 7 0 0 1 18 6l2 2M4 16l2 2a7 7 0 0 0 12.4-3" /></svg>
        </button>
      </span>
    </div>
  );
}
