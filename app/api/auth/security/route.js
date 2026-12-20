import { proxyAuthenticatedAuthRequest } from "../../../../lib/auth-proxy";

export async function GET(request) {
  return proxyAuthenticatedAuthRequest(request, "security");
}
