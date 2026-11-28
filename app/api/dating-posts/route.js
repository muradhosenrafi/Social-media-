import { proxyDatingRequest } from "./proxy.js";

export async function GET(request) {
  return proxyDatingRequest(request);
}

export async function POST(request) {
  return proxyDatingRequest(request);
}
