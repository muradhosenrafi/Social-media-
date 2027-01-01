import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const API_URL = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");

function verifyToken(token) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32 || typeof token !== "string" || token.length > 4096) return false;
  const parts = token.split(".");
  try {
    // Legacy sessions used payload.signature; new backend sessions are signed JWTs.
    if (parts.length === 2) {
      const [payload, providedSignature] = parts;
      if (!payload || !providedSignature) return false;
      const expected = Buffer.from(createHmac("sha256", secret).update(payload).digest("base64url"));
      const actual = Buffer.from(providedSignature);
      if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return false;
      const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
      return typeof claims.sub === "string" && claims.sub.length > 0 &&
        Number.isInteger(claims.exp) && claims.exp > Math.floor(Date.now() / 1000)
        ? claims.sub
        : null;
    }

    if (parts.length !== 3 || parts.some((part) => !part)) return false;
    const [encodedHeader, encodedPayload, providedSignature] = parts;
    const signedValue = `${encodedHeader}.${encodedPayload}`;
    const expected = Buffer.from(createHmac("sha256", secret).update(signedValue).digest("base64url"));
    const actual = Buffer.from(providedSignature);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return false;
    const header = JSON.parse(Buffer.from(encodedHeader, "base64url").toString("utf8"));
    const claims = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
    const now = Math.floor(Date.now() / 1000);
    if (header.alg !== "HS256" || header.typ !== "JWT") return false;
    if (claims.iss !== "datenexa-api" || claims.aud !== "datenexa-web") return false;
    if (typeof claims.sub !== "string" || !claims.sub || typeof claims.ver !== "string" || !claims.ver) return false;
    if (!Number.isInteger(claims.iat) || claims.iat > now + 60 || !Number.isInteger(claims.exp) || claims.exp <= now || claims.exp - claims.iat > 7 * 24 * 60 * 60) return false;
    return typeof claims.jti === "string" && claims.jti.length >= 20 ? claims.sub : null;
  } catch {
    return null;
  }
}

export async function requireAuth() {
  const token = (await cookies()).get("dateNexa_session")?.value;
  const userId = verifyToken(token);
  if (!userId) redirect("/login");
  try {
    const response = await fetch(`${API_URL}/api/auth/me`, {
      headers: { Cookie: `dateNexa_session=${token}` },
      cache: "no-store",
    });
    if (response.status === 401 || response.status === 403) redirect("/login?session=expired");
    if (response.ok) {
      const data = await response.json().catch(() => null);
      if (!data?.success || String(data.user?.id) !== userId) redirect("/login?session=expired");
    }
  } catch (error) {
    if (error?.digest?.startsWith("NEXT_REDIRECT")) throw error;
    // Keep the stateless signature check as a fallback if the API is temporarily unavailable.
  }
  return userId;
}
