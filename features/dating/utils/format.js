const BANGLA_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBanglaNumber(value) {
  return String(value ?? "").replace(/\d/g, (digit) => BANGLA_DIGITS[Number(digit)] || digit);
}

export function formatBanglaCurrency(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return "৳০";
  return `৳${toBanglaNumber(num.toLocaleString("en-US"))}`;
}

export function formatBanglaTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "এইমাত্র";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${toBanglaNumber(diffMin)} মিনিট আগে`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${toBanglaNumber(diffHr)} ঘণ্টা আগে`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${toBanglaNumber(diffDay)} দিন আগে`;
  return date.toLocaleDateString("bn-BD", { day: "numeric", month: "short", year: "numeric" });
}
