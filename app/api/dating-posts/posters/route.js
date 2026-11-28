import { proxyDatingRequest } from "../proxy.js";

export async function GET(request) {
  return proxyDatingRequest(request, ["posters"]);
}
