"use client";

import Link from "next/link";
import { MessageIcon } from "@/components/ui/Icons";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export default function SiteFooter() {
  const { t } = useLanguage();

  return (
    <footer className="mx-auto mb-24 mt-8 w-full max-w-[1440px] border-t border-ink/15 px-4 py-5 lg:mb-6 lg:px-6">
      <Link
        href="/faq"
        className="inline-flex items-center gap-3 rounded-xl py-2 text-sm font-semibold text-ink/75 transition hover:text-maroon-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon-200"
      >
        <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-maroon-100 text-maroon-700">
          <MessageIcon className="h-[18px] w-[18px]" />
        </span>
        <span>{t("menu.faq")}</span>
      </Link>
    </footer>
  );
}
