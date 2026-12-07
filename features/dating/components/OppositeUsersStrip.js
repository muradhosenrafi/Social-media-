"use client";

import Link from "next/link";
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import { Avatar } from "@/shared/components/ui";
import { toBanglaNumber } from "../utils";

export default function OppositeUsersStrip({ role, users = [] }) {
  if (!users.length) return null;
  return (
    <section className="rounded-2xl border border-ink/10 bg-surface p-4 shadow-sm">
      <h2 className="text-sm font-bold text-ink">
        {role === "partner" ? "যাচাইকৃত ক্লায়েন্টবৃন্দ" : "যাচাইকৃত পার্টনারবৃন্দ"} (
        {toBanglaNumber(users.length)})
      </h2>
      <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
        {users.map((person) => (
          <Link
            key={person.id}
            href={`/profile/${encodeURIComponent(person.username)}`}
            className="flex shrink-0 items-center gap-2.5 rounded-full border border-ink/10 bg-muted/60 px-3 py-1.5 transition hover:border-maroon-200 hover:bg-maroon-50"
          >
            <Avatar size={28} tone="soft" src={person.avatar} name={person.name} />
            <span className="flex items-center gap-1 text-xs font-bold text-ink">
              {person.name}
              {person.verified && <VerifiedBadge />}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
