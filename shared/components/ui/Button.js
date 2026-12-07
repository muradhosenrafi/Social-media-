"use client";

export default function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  children,
  ...props
}) {
  const variants = {
    primary:
      "bg-maroon-700 text-white shadow-sm hover:bg-maroon-900 focus-visible:ring-4 focus-visible:ring-maroon-200",
    secondary:
      "bg-surface text-ink/80 ring-1 ring-ink/10 hover:bg-maroon-50 hover:text-maroon-700",
    success: "bg-emerald-600 text-white hover:bg-emerald-700",
    dangerOutline:
      "border border-ink/20 bg-surface text-ink hover:bg-red-50 hover:text-red-700",
    outlineMaroon:
      "border border-maroon-200 bg-surface text-maroon-700 shadow-xs hover:bg-maroon-50",
    ghost: "text-ink/70 hover:bg-muted",
  };
  const sizes = {
    xs: "px-3.5 py-1.5 text-xs",
    sm: "px-4 py-2 text-xs",
    md: "px-5 py-2 text-xs",
  };
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full font-bold transition focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
