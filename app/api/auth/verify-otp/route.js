import { NextResponse } from "next/server";

const API_URL = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid verification request." }, { status: 400 });
  }

  try {
    const upstream = await fetch(`${API_URL}/api/auth/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => ({ success: false, message: "Could not verify the code." }));
    const response = NextResponse.json(data, { status: upstream.status });
    const sessionCookie = upstream.headers.get("set-cookie");
    if (sessionCookie) response.headers.set("set-cookie", sessionCookie);
    return response;
  } catch {
    return NextResponse.json({ success: false, message: "Could not connect to the DateNexa backend." }, { status: 502 });
  }
}
