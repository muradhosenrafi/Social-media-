"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { ChevronDownIcon } from "@/components/ui/Icons";
import HomeOnlyAdSlot from "@/components/ads/HomeOnlyAdSlot";
import { DatingSidebar } from "@/features/dating";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { currentUser } from "@/lib/mock-data";
import { useFriendCounts } from "@/lib/useFriendCounts";
import DatingPosterList from "@/components/sidebar/DatingPosterList";
import ProfileSummary from "@/components/sidebar/ProfileSummary";
import SidebarLink from "@/components/sidebar/SidebarLink";

export default function LeftSidebar({ initialProfile }) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const [more, setMore] = useState(false);
  const friendCounts = useFriendCounts();

  if (pathname.startsWith("/dating")) {
    return (
      <aside aria-label="ডেটিং সাইডবার" className="flex min-h-[calc(100vh-6rem)] flex-col gap-5">
        <ProfileSummary user={currentUser} initialProfile={initialProfile} />
        <hr className="border-ink/10" />
        <Suspense fallback={null}>
          <DatingSidebar initialProfile={initialProfile} />
        </Suspense>
      </aside>
    );
  }

  // প্রোফাইল পেজে আলাদা সাইডবার (নাম + ব্যালেন্স + Content / Engagement)
  if (pathname.startsWith("/profile")) {
    const linkCls =
      "block rounded-lg px-1 py-1 text-sm font-medium transition hover:text-maroon-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon-200";
    return (
      <aside aria-label="Sidebar" className="flex min-h-[calc(100vh-6rem)] flex-col gap-5">
        <ProfileSummary user={currentUser} initialProfile={initialProfile} />
        <hr className="border-ink/60" />
        <nav className="space-y-2 pl-8">
          <Link href="/content" className={linkCls}>
            {t("sidebar.content")}
          </Link>
          <Link href="/engagement" className={linkCls}>
            {t("sidebar.engagement")}
          </Link>
        </nav>
      </aside>
    );
  }

  return (
    <aside aria-label="Sidebar" className="flex min-h-[calc(100vh-6rem)] flex-col gap-6">
      <ProfileSummary user={currentUser} initialProfile={initialProfile} />

      <nav className="space-y-2">
        <SidebarLink href="/friend-requests" label={t("sidebar.friendRequests")} count={friendCounts.incoming} />
        <SidebarLink href="/friends" label={t("sidebar.allFriends")} />
        {more && (
          <>
            <SidebarLink href="/dating" label={t("nav.dating")} />
            <SidebarLink href="/messages" label={t("nav.messages")} />
            <SidebarLink href="/saved" label="Saved posts" />
          </>
        )}
      </nav>

      <button
        type="button"
        onClick={() => setMore((v) => !v)}
        aria-expanded={more}
        className="flex w-full items-center justify-center gap-2 border-b border-ink/60 pb-2 text-sm font-medium hover:text-maroon-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon-200"
      >
        {more ? t("sidebar.seeLess") : t("sidebar.seeMore")}
        <ChevronDownIcon className={`h-5 w-5 transition ${more ? "rotate-180" : ""}`} />
      </button>

      <HomeOnlyAdSlot placement="leftbar" />
      <DatingPosterList />
    </aside>
  );
}
