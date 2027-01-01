export async function postSocialApi(path, options = {}) {
  const response = await fetch(path, {
    cache: "no-store", ...options,
    headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) throw new Error(data.message || "Request failed. Please try again.");
  return data;
}
