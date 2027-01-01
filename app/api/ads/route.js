import { proxyPostRequest } from "../posts/proxy.js";

export async function GET(request) {
  return proxyPostRequest(request, [], "ads");
}
