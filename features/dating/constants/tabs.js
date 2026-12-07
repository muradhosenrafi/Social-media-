export const DATING_UPDATED_EVENT = "dateNexa:dating-updated";
export const DATING_POSTED_EVENT = "dateNexa:dating-posted";
export const NOTIFICATIONS_CHANGED_EVENT = "dateNexa:notifications-changed";

export const VALID_TAB_KEYS = ["home", "req", "all", "conf", "pay"];

export function normalizeDatingTab(rawTab) {
  return VALID_TAB_KEYS.includes(rawTab) ? rawTab : "home";
}

export function getDatingTabs(role) {
  const targetLabel = role === "partner" ? "ক্লায়েন্ট" : "পার্টনার";
  return [
    { key: "home", label: "ফিড" },
    { key: "req", label: `${targetLabel} রিকোয়েস্ট`, hasBadge: true },
    { key: "all", label: `সব ${targetLabel}` },
    { key: "conf", label: "কনফার্ম রিকোয়েস্ট" },
    { key: "pay", label: "পেমেন্ট" },
  ];
}
