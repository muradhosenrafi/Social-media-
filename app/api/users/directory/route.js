import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const API_URL = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");

export async function GET(request) {
  const token = (await cookies()).get("dateNexa_session")?.value;
  if (!token) return NextResponse.json({ success: false, message: "Please log in to continue." }, { status: 401 });

  try {
    const cursor = new URL(request.url).searchParams.get("cursor") || "";
    const search = new URL(request.url).searchParams.get("q") || "";
    const params = new URLSearchParams();
    if (cursor) params.set("cursor", cursor);
    if (search) params.set("q", search);
    const query = params.size ? `?${params.toString()}` : "";
    const upstream = await fetch(`${API_URL}/api/users/directory${query}`, {
      headers: { Cookie: `dateNexa_session=${token}` },
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => ({ success: false, message: "Could not load users." }));
    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json({ success: false, message: "Could not connect to the DateNexa backend." }, { status: 502 });
  }
}
