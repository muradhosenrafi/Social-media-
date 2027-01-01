"use client";

export default function LoadMorePosts({ page }) {
  if (!page.cursor && !page.error) return null;
  return <div className="space-y-2 text-center">
    {page.error && <p role="alert" className="text-sm text-red-600">{page.error}</p>}
    {page.cursor && <button type="button" onClick={page.loadMore} disabled={page.loading}
      className="rounded-full border border-ink/15 bg-surface px-5 py-2 text-sm font-semibold text-ink hover:bg-muted disabled:opacity-50">
      {page.loading ? "Loading…" : "See more posts"}
    </button>}
  </div>;
}
