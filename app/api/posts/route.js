import { proxyPostRequest } from "./proxy.js";

export async function GET(request) {
  return proxyPostRequest(request);
}

export async function POST(request) {
  return proxyPostRequest(request);
}
