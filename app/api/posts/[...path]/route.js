import { proxyPostRequest } from "../proxy.js";

async function proxy(request, context) {
  const { path = [] } = await context.params;
  return proxyPostRequest(request, path);
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
