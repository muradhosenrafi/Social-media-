import { proxyPostRequest } from "../../posts/proxy.js";

async function proxy(request, context) {
  const { path = [] } = await context.params;
  return proxyPostRequest(request, path, "messages");
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
