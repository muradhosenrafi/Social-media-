"use client";

export default function Chip({ tone = "neutral", className = "", children }) {
  const tones = {
    neutral: "bg-muted text-ink/80",
    maroon: "bg-maroon-50 text-maroon-700 ring-1 ring-maroon-200",
    maroonSolid: "bg-maroon-700 text-white shadow-xs",
    maroonSoft: "bg-maroon-100 text-maroon-700",
    success: "bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/30",
    warning: "bg-amber-500/15 text-amber-800 ring-1 ring-amber-500/30",
    danger: "bg-red-500/15 text-red-700",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${tones[tone] || tones.neutral} ${className}`}
    >
      {children}
    </span>
  );
}
