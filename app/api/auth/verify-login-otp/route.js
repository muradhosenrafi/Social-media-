import { proxyAuthRequest } from "../../../../lib/auth-proxy";

export async function POST(request) {
  return proxyAuthRequest(request, "verify-login-otp");
}
