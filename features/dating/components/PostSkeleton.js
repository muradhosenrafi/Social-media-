"use client";

export default function PostSkeleton({ count = 3 }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="লোড হচ্ছে">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-2xl border border-ink/10 bg-surface p-5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-full bg-muted" />
              <div className="space-y-2">
                <div className="h-3.5 w-32 rounded-full bg-muted" />
                <div className="h-2.5 w-20 rounded-full bg-muted" />
              </div>
            </div>
            <div className="h-7 w-20 rounded-full bg-muted" />
          </div>
          <div className="mt-4 space-y-2">
            <div className="h-3 w-full rounded-full bg-muted" />
            <div className="h-3 w-3/4 rounded-full bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}
