import os from "node:os";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const configured = process.env.PHONE_CAMERA_ORIGIN?.replace(/\/+$/, "");
  const addresses = Object.values(os.networkInterfaces()).flat().filter((item) => item?.family === "IPv4" && !item.internal).map((item) => `http://${item.address}:3000`);
  const origins = [...new Set([configured, ...addresses].filter(Boolean))];
  return Response.json({ origins }, { headers: { "Cache-Control": "no-store" } });
}
