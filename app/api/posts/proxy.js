import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const API_URL = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");

export async function proxyPostRequest(request, path = [], apiResource = "posts") {
  const token = (await cookies()).get("dateNexa_session")?.value;
  if (!token) return NextResponse.json({ success: false, message: "Please log in to continue." }, { status: 401 });
  try {
    const suffix = path.map((part) => encodeURIComponent(part)).join("/");
    const query = new URL(request.url).search;
    const options = { method: request.method, headers: { Cookie: `dateNexa_session=${token}` }, cache: "no-store" };
    if (["POST", "PATCH", "PUT"].includes(request.method)) {
      if (request.headers.get("content-type")?.includes("multipart/form-data")) {
        options.body = await request.formData();
      } else {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(await request.json());
      }
    }
    const upstream = await fetch(`${API_URL}/api/${apiResource}${suffix ? `/${suffix}` : ""}${query}`, options);
    const data = await upstream.json().catch(() => ({ success: false, message: "Could not update posts." }));
    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json({ success: false, message: "Could not connect to the DateNexa backend." }, { status: 502 });
  }
}
