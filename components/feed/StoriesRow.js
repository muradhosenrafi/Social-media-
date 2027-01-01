"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import IconButton from "@/components/ui/IconButton";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/Icons";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export default function StoriesRow() {
  const { t } = useLanguage();
  const listRef = useRef(null);
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);

  const scroll = (dir) => listRef.current?.scrollBy({ left: dir * 260, behavior: "smooth" });

  useEffect(() => {
    let active = true;
    fetch("/api/users/nearby", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.success) throw new Error(data.message || "Could not load nearby profiles.");
        if (active) setProfiles(Array.isArray(data.users) ? data.users : []);
      })
      .catch(() => { if (active) setProfiles([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (!loading && profiles.length === 0) return null;

  return (
    <div className="flex items-center gap-2">
      {/* তীর শুধু বড় স্ক্রিনে; ফোনে আঙুলে সোয়াইপ করা যায় */}
      <span className="hidden sm:block">
        <IconButton label={t("stories.prev")} onClick={() => scroll(-1)}>
          <ChevronLeftIcon className="h-5 w-5" />
        </IconButton>
      </span>

      <ul
        ref={listRef}
        className="flex min-w-0 flex-1 items-start gap-4 overflow-x-auto px-2 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {profiles.map((person) => (
          <li key={person.id} className="w-[116px] shrink-0 text-center">
            <Link
              href={`/profile/${encodeURIComponent(person.username)}`}
              aria-label={`Open ${person.name}'s profile`}
              title={person.name}
              className="flex flex-col items-center rounded-2xl px-1 py-1 hover:text-maroon-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon-200"
            >
              <span className="rounded-full bg-surface p-1 shadow-md ring-2 ring-transparent ring-offset-2 ring-offset-surface">
                <Avatar size={96} tone="soft" src={person.avatar} name={person.name} />
              </span>
              <span className="mt-3 block min-h-9 w-full overflow-hidden text-center text-xs font-semibold leading-4 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] [overflow-wrap:anywhere]">{person.name}</span>
            </Link>
          </li>
        ))}
      </ul>

      <span className="hidden sm:block">
        <IconButton label={t("stories.next")} onClick={() => scroll(1)}>
          <ChevronRightIcon className="h-5 w-5" />
        </IconButton>
      </span>
    </div>
  );
}
