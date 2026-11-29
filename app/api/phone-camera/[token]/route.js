export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const API_URL = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");

async function proxy(request, context, method) {
  const { token } = await context.params;
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return Response.json({ success: false, message: "Invalid or expired phone link." }, { status: 404 });
  const body = method === "POST" ? await request.text() : undefined;
  const response = await fetch(`${API_URL}/api/verification/camera-sessions/${encodeURIComponent(token)}/image`, {
    method, headers: method === "POST" ? { "Content-Type": "application/json" } : undefined, body, cache: "no-store",
  });
  return new Response(await response.text(), { status: response.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

export function POST(request, context) { return proxy(request, context, "POST"); }
