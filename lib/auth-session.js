import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

function verifyToken(token) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32 || typeof token !== "string") return false;
  const [payload, providedSignature, extra] = token.split(".");
  if (!payload || !providedSignature || extra) return false;
  try {
    const expected = Buffer.from(createHmac("sha256", secret).update(payload).digest("base64url"));
    const actual = Buffer.from(providedSignature);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return false;
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof claims.sub === "string" && claims.sub.length > 0 && claims.exp > Math.floor(Date.now() / 1000)
      ? claims.sub
      : null;
  } catch {
    return null;
  }
}

export async function requireAuth() {
  const token = (await cookies()).get("dateNexa_session")?.value;
  const userId = verifyToken(token);
  if (!userId) redirect("/login");
  return userId;
}
