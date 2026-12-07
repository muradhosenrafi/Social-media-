"use client";

export default function EmptyState({ title, description }) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-surface p-8 text-center shadow-sm">
      <p className="text-base font-bold text-ink">{title}</p>
      {description && <p className="mt-1 text-sm text-ink/60">{description}</p>}
    </div>
  );
}
