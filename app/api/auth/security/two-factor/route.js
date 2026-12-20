import { proxyAuthenticatedAuthRequest } from "../../../../../lib/auth-proxy";

export async function PUT(request) {
  return proxyAuthenticatedAuthRequest(request, "security/two-factor");
}
