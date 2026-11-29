"use client";

import IconButton from "@/components/ui/IconButton";
import { BellIcon, MessageIcon } from "@/components/ui/Icons";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { useFriendCounts } from "@/lib/useFriendCounts";
import AccountMenu from "./AccountMenu";

export default function Navbar({ initialProfile }) {
  const { t } = useLanguage();
  const friendCounts = useFriendCounts();

  return (
    <nav aria-label="Main" className="flex items-center justify-end gap-3">
      <IconButton href="/messages" label={t("nav.messages")}>
        <MessageIcon className="h-7 w-7" />
      </IconButton>

      <IconButton href="/notifications" label={t("nav.notifications")} className="relative">
        <BellIcon className="h-7 w-7" />
        {friendCounts.notifications > 0 && (
          <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-maroon-700 px-1 text-center text-[10px] leading-5 text-white ring-2 ring-surface">
            {friendCounts.notifications > 99 ? "99+" : friendCounts.notifications}
          </span>
        )}
      </IconButton>

      <AccountMenu variant="navbar" initialProfile={initialProfile} />
    </nav>
  );
}
