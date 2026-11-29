"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");

export default function NoticeBanner() {
  const { t } = useLanguage();
  const [messages, setMessages] = useState(() => [t("notice.1"), t("notice.2")]);

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/api/attention`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (active && data?.success && Array.isArray(data.messages)) setMessages(data.messages);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  if (!messages.length) return null;

  return (
    <div className="marquee overflow-hidden bg-maroon-500 text-white" role="region" aria-label={t("notice.label")}>
      <div className="marquee-track py-3.5 text-sm">
        {[0, 1, 2, 3].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy > 0 ? true : undefined}>
            {messages.map((m) => (
              <span key={m} className="whitespace-nowrap px-10">
                {m}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
