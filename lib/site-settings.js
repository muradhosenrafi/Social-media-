import { cache } from "react";

const defaults = {
  siteName: "DateNexa",
  maintenanceMode: false,
  maintenanceMessage: "Please check back soon.",
  announcement: "",
};

export const getSiteSettings = cache(async () => {
  const api = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");
  try {
    const response = await fetch(`${api}/api/attention/site`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return defaults;
    const data = await response.json();
    return data.success ? { ...defaults, ...data } : defaults;
  } catch {
    return defaults;
  }
});
