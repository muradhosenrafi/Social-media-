import { NextResponse } from "next/server";

const API_URL = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");

export async function GET(request) {
  const query = new URL(request.url).searchParams.toString();
  try {
    const upstream = await fetch(`${API_URL}/api/users/username-suggestions?${query}`, { cache: "no-store" });
    const data = await upstream.json().catch(() => ({ success: false, message: "Could not load username suggestions." }));
    return NextResponse.json(data, { status: upstream.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ success: false, message: "Could not connect to the DateNexa backend." }, { status: 502 });
  }
}
