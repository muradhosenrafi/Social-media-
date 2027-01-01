import { NextResponse } from "next/server";

const API_URL = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");

export async function proxyAuthRequest(request, endpoint) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid authentication request." }, { status: 400 });
  }

  try {
    const upstream = await fetch(`${API_URL}/api/auth/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => ({ success: false, message: "The authentication service returned an invalid response." }));
    const response = NextResponse.json(data, { status: upstream.status });
    const sessionCookie = upstream.headers.get("set-cookie");
    if (sessionCookie) response.headers.set("set-cookie", sessionCookie);
    else if (endpoint === "login" && [401, 403, 404].includes(upstream.status)) {
      response.cookies.set("dateNexa_session", "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
    }
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return NextResponse.json(
      { success: false, message: "Could not connect to the DateNexa backend. Check that the backend and database are running." },
      { status: 502 }
    );
  }
}

export async function proxyAuthenticatedAuthRequest(request, endpoint) {
  const method = request.method.toUpperCase();
  const headers = { Cookie: request.headers.get("cookie") || "" };
  const options = { method, headers, cache: "no-store" };
  if (method !== "GET" && method !== "HEAD") {
    headers["Content-Type"] = "application/json";
    try {
      options.body = JSON.stringify(await request.json());
    } catch {
      return NextResponse.json({ success: false, message: "Invalid security settings request." }, { status: 400 });
    }
  }

  try {
    const upstream = await fetch(`${API_URL}/api/auth/${endpoint}`, options);
    const data = await upstream.json().catch(() => ({ success: false, message: "The security service returned an invalid response." }));
    const response = NextResponse.json(data, { status: upstream.status });
    const sessionCookie = upstream.headers.get("set-cookie");
    if (sessionCookie) response.headers.set("set-cookie", sessionCookie);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return NextResponse.json(
      { success: false, message: "Could not connect to the DateNexa backend. Check that the backend and database are running." },
      { status: 502 }
    );
  }
}
