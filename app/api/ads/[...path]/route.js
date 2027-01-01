import { proxyPostRequest } from "../../posts/proxy.js";

async function proxy(request, context) {
  const { path = [] } = await context.params;
  return proxyPostRequest(request, path, "ads");
}

export const POST = proxy;
