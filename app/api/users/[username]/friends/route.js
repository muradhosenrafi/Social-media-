import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const API_URL = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");

export async function GET(request, { params }) {
  const token = (await cookies()).get("dateNexa_session")?.value;
  if (!token) return NextResponse.json({ success: false, message: "Please log in to continue." }, { status: 401 });
  try {
    const { username } = await params;
    const query = new URL(request.url).search;
    const response = await fetch(`${API_URL}/api/users/${encodeURIComponent(username)}/friends${query}`, {
      headers: { Cookie: `dateNexa_session=${token}` }, cache: "no-store",
    });
    const data = await response.json().catch(() => ({ success: false, message: "Could not load friends." }));
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ success: false, message: "Could not connect to the DateNexa backend." }, { status: 502 });
  }
}
