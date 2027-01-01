"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");
const DEFAULT_STYLE = { backgroundColor: "#920b89", textColor: "#ffffff", fontSize: 14, bold: false };

function safeColor(value, fallback) {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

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
  const [style, setStyle] = useState(DEFAULT_STYLE);

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/api/attention`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (active && data?.success && Array.isArray(data.messages)) {
          setMessages(normalizeMessages(data.messages));
          setStyle({
            backgroundColor: safeColor(data.backgroundColor, DEFAULT_STYLE.backgroundColor),
            textColor: safeColor(data.textColor, DEFAULT_STYLE.textColor),
            fontSize: Number.isInteger(data.fontSize) && data.fontSize >= 12 && data.fontSize <= 28 ? data.fontSize : DEFAULT_STYLE.fontSize,
            bold: typeof data.bold === "boolean" ? data.bold : DEFAULT_STYLE.bold,
          });
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  if (!messages.length) return null;

  return (
    <div
      className="marquee overflow-hidden"
      style={{ backgroundColor: style.backgroundColor, color: style.textColor }}
      role="region"
      aria-label={t("notice.label")}
    >
      <div className="marquee-track py-3.5" style={{ fontSize: `${style.fontSize}px`, fontWeight: style.bold ? 700 : 400 }}>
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
