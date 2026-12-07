import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const rawApiUrl = [process.env.API_URL, process.env.NEXT_PUBLIC_API_URL, "http://localhost:5001"].find(
  (value) => typeof value === "string" && /^https?:\/\//i.test(value.trim()),
);
const API_URL = rawApiUrl.trim().replace(/\/+$/, "");

export async function proxyDatingDashboardRequest(request, path = []) {
  const token = (await cookies()).get("dateNexa_session")?.value;
  if (!token) {
    return NextResponse.json({ success: false, message: "অনুগ্রহ করে আগে লগইন করুন।" }, { status: 401 });
  }
  try {
    const suffix = path.map((part) => encodeURIComponent(part)).join("/");
    const query = new URL(request.url).search;
    const options = {
      method: request.method,
      headers: { Cookie: `dateNexa_session=${token}` },
      cache: "no-store",
    };
    if (["POST", "PATCH", "PUT"].includes(request.method)) {
      options.headers["Content-Type"] = "application/json";
      const bodyText = await request.text();
      options.body = bodyText || "{}";
    }
    const upstream = await fetch(`${API_URL}/api/dating${suffix ? `/${suffix}` : ""}${query}`, options);
    const data = await upstream.json().catch(() => ({
      success: false,
      message: "ডেটিং তথ্য আপডেট করা যায়নি।",
    }));
    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json(
      { success: false, message: "DateNexa সার্ভারের সাথে সংযোগ করা যায়নি।" },
      { status: 502 },
    );
  }
}
