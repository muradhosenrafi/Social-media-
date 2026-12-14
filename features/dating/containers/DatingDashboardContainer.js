"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { useRegisteredProfile } from "@/lib/registered-profile";
import { useVerification } from "@/lib/verification";
import { Chip } from "@/shared/components/ui";
import { DashboardLayout } from "@/shared/layouts";
import { MobileTabRow } from "../components";
import { DASHBOARD_HEADER, normalizeDatingTab } from "../constants";
import { useDatingNotifications } from "../hooks";
import { getRoleLabel, resolveProfileSummary } from "../utils";
import ConfirmedContainer from "./ConfirmedContainer";
import DatingFeedContainer from "./DatingFeedContainer";
import PaymentContainer from "./PaymentContainer";
import RequestsContainer from "./RequestsContainer";

export default function DatingDashboardContainer({ initialProfile = null }) {
  const { t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const verification = useVerification();
  const registeredProfile = useRegisteredProfile();
  const profile = initialProfile || registeredProfile;

  const verified = verification.status === "verified" || profile?.identityVerified === true;
  const { name, avatar, role } = resolveProfileSummary(profile);
  const activeTab = normalizeDatingTab(searchParams.get("tab") || "home");

  const { pendingCount, emitPendingCount, notifyBellChanged } = useDatingNotifications();
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  // Existing verification guard — preserved untouched
  if (!verified) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-bold">{t("dating.verifyTitle")}</h1>
        <p className="mt-2 text-ink/70">{t("dating.verifyDesc")}</p>
        <Link
          className="mt-5 inline-flex rounded-xl bg-maroon-700 px-5 py-3 font-semibold text-white"
          href="/settings/verification"
        >
          {t("dating.verifyButton")}
        </Link>
      </section>
    );
  }

  const switchTab = (tabKey) => {
    setNotice("");
    setActionError("");
    router.push(tabKey === "home" ? "/dating" : `/dating?tab=${tabKey}`);
  };

  return (
    <DashboardLayout>
      <header className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div>
          <h1 className="text-xl font-bold text-ink sm:text-2xl">{DASHBOARD_HEADER.title}</h1>
          <p className="mt-0.5 text-xs text-ink/65 sm:text-sm">
            {DASHBOARD_HEADER.subtitle[role]}
          </p>
        </div>
        <Chip tone="maroonSolid" className="px-3.5 py-1">
          {getRoleLabel(role)}
        </Chip>
      </header>

      <MobileTabRow
        role={role}
        activeTab={activeTab}
        pendingCount={pendingCount}
        onSelectTab={switchTab}
      />

      {notice && (
        <p role="status" className="rounded-2xl bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-700">
          {notice}
        </p>
      )}
      {actionError && (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700">
          {actionError}
        </p>
      )}

      {activeTab === "pay" ? (
        <PaymentContainer
          role={role}
          currentUserId={initialProfile?.id || initialProfile?._id || initialProfile?.userId || ""}
          currentUserName={initialProfile?.name || ""}
          balance={initialProfile?.walletBalance ?? initialProfile?.balance ?? 0}
        />
      ) : activeTab === "req" ? (
        <RequestsContainer
          pendingCount={pendingCount}
          onPendingCount={emitPendingCount}
          onBellChanged={notifyBellChanged}
          onNotice={setNotice}
          onError={setActionError}
        />
      ) : activeTab === "conf" ? (
        <ConfirmedContainer onPendingCount={emitPendingCount} />
      ) : (
        <DatingFeedContainer
          tab={activeTab}
          role={role}
          avatar={avatar}
          name={name}
          pendingCount={pendingCount}
          onPendingCount={emitPendingCount}
          onBellChanged={notifyBellChanged}
          onNotice={setNotice}
          onError={setActionError}
          onSwitchTab={switchTab}
        />
      )}
    </DashboardLayout>
  );
}
