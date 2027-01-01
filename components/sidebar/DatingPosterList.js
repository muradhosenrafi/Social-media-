"use client";

import { useEffect, useState } from "react";
import PersonRow from "@/components/sidebar/PersonRow";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const EVENT = "dateNexa:dating-posted";

function mergePeople(existing, incoming) {
  const people = new Map(existing.filter((person) => person?.id && person?.username).map((person) => [person.id, person]));
  if (Array.isArray(incoming)) {
    for (const person of incoming) {
      if (person?.id && person?.username && !people.has(person.id)) people.set(person.id, person);
    }
  }
  return [...people.values()];
}

export default function DatingPosterList() {
  const { t } = useLanguage();
  const [users, setUsers] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const loadPage = async (nextCursor, append) => {
    const query = nextCursor ? `?cursor=${encodeURIComponent(nextCursor)}` : "";
    const response = await fetch(`/api/dating-posts/posters${query}`, { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.success) throw new Error(data.message || "Could not load dating post authors.");
    setUsers((current) => {
      return mergePeople(append ? current : [], data.users);
    });
    setCursor(data.nextCursor || null);
  };

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/dating-posts/posters", { cache: "no-store" });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.success) throw new Error(data.message || "Could not load dating post authors.");
        if (active) {
          setUsers(mergePeople([], data.users));
          setCursor(data.nextCursor || null);
        }
      } catch (loadError) {
        if (active) setError(loadError.message || "Could not load dating post authors.");
      } finally {
        if (active) setLoading(false);
      }
    };
    refresh();
    window.addEventListener(EVENT, refresh);
    return () => {
      active = false;
      window.removeEventListener(EVENT, refresh);
    };
  }, []);

  const showMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    setError("");
    try {
      await loadPage(cursor, true);
    } catch (loadError) {
      setError(loadError.message || "Could not load more dating post authors.");
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <section aria-label="Dating post authors" className="space-y-3">
      {loading ? <p className="text-sm text-ink/55">Loading dating post authors…</p> : null}
      {!loading && users.length === 0 && <p className="text-sm text-ink/55">No dating posts yet.</p>}
      <ul className="space-y-4">
        {users.map((person) => <li key={person.id}><PersonRow person={person} /></li>)}
      </ul>
      {error && <p role="status" className="text-xs text-red-600">{error}</p>}
      {cursor && (
        <button type="button" onClick={showMore} disabled={loadingMore} className="w-full rounded-lg px-3 py-2 text-sm font-semibold text-maroon-700 hover:bg-maroon-50 disabled:opacity-60">
          {loadingMore ? "Loading…" : t("sidebar.seeMore")}
        </button>
      )}
    </section>
  );
}
