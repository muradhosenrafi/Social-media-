import { proxyPersonalProfileRequest } from "./proxy";

export async function POST(request) {
  return proxyPersonalProfileRequest(request, ["upload-signature"]);
}
