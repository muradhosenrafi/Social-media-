"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");

function normalizeMessages(items) {
  return items.flatMap((item, index) => {
    const text = typeof item === "string" ? item : typeof item?.text === "string" ? item.text : "";
    if (!text.trim() || (typeof item === "object" && item?.enabled === false)) return [];
    const id = typeof item === "object" && item ? item.id || item._id || `notice-${index}` : `notice-${index}`;
    return [{ id: String(id), text }];
  });
}

export default function NoticeBanner() {
  const { t } = useLanguage();
  const [messages, setMessages] = useState(() => normalizeMessages([t("notice.1"), t("notice.2")]));

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/api/attention`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (active && data?.success && Array.isArray(data.messages)) setMessages(normalizeMessages(data.messages)); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  if (!messages.length) return null;

  return (
    <div className="marquee overflow-hidden bg-maroon-500 text-white" role="region" aria-label={t("notice.label")}>
      <div className="marquee-track py-3.5 text-sm">
        {[0, 1, 2, 3].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy > 0 ? true : undefined}>
            {messages.map((message, index) => (
              <span key={`${message.id}-${index}`} className="whitespace-nowrap px-10">
                {message.text}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
