"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckIcon,
  HeartOutlineIcon,
  HomeIcon,
  UsersIcon,
  WalletIcon,
} from "@/components/ui/Icons";
import { useRegisteredProfile } from "@/lib/registered-profile";
import { getDatingTabs, normalizeDatingTab } from "../constants";
import { useDatingNotifications } from "../hooks";
import { resolveAccountRole, toBanglaNumber } from "../utils";

const ICON_MAP = {
  home: HomeIcon,
  req: HeartOutlineIcon,
  all: UsersIcon,
  conf: CheckIcon,
  pay: WalletIcon,
};

export default function DatingSidebar({ initialProfile }) {
  const searchParams = useSearchParams();
  const registeredProfile = useRegisteredProfile();
  const profile = initialProfile || registeredProfile;
  const role = resolveAccountRole(profile);
  const activeTab = normalizeDatingTab(searchParams.get("tab") || "home");
  const { pendingCount } = useDatingNotifications();

  return (
    <nav aria-label="ডেটিং নেভিগেশন" className="space-y-1.5">
      {getDatingTabs(role).map((tab) => {
        const active = activeTab === tab.key;
        const Icon = ICON_MAP[tab.key] || HomeIcon;
        return (
          <Link
            key={tab.key}
            href={tab.key === "home" ? "/dating" : `/dating?tab=${tab.key}`}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-full px-3.5 py-2.5 text-[15px] font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon-200 ${
              active
                ? "bg-maroon-700 text-white shadow-sm"
                : "text-ink/85 hover:bg-maroon-50 hover:text-maroon-700"
            }`}
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            <span className="flex-1 truncate">{tab.label}</span>
            {tab.hasBadge && pendingCount > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                  active ? "bg-white text-maroon-700" : "bg-maroon-700 text-white"
                }`}
              >
                {toBanglaNumber(pendingCount)}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
