import { proxyAuthenticatedAuthRequest } from "../../../../../../lib/auth-proxy";

export async function POST(request) {
  return proxyAuthenticatedAuthRequest(request, "security/two-factor/confirm");
}
