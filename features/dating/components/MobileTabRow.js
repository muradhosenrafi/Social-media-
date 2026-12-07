"use client";

import { getDatingTabs } from "../constants";
import { toBanglaNumber } from "../utils";

export default function MobileTabRow({ role, activeTab, pendingCount, onSelectTab }) {
  const tabs = getDatingTabs(role);
  return (
    <nav aria-label="মোবাইল ডেটিং মেনু" className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
      {tabs.map((tab) => {
        const active = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onSelectTab(tab.key)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
              active
                ? "bg-maroon-700 text-white shadow-sm"
                : "bg-surface text-ink/80 ring-1 ring-ink/10 hover:bg-maroon-50"
            }`}
          >
            <span>{tab.label}</span>
            {tab.hasBadge && pendingCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  active ? "bg-white text-maroon-700" : "bg-maroon-700 text-white"
                }`}
              >
                {toBanglaNumber(pendingCount)}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
