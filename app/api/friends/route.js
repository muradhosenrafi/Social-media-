import { proxyFriendRequest } from "./proxy.js";

export async function GET(request) {
  return proxyFriendRequest(request);
}
