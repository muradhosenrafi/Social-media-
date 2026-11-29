import { proxyNotificationRequest } from "../proxy.js";

async function proxy(request, context) {
  const { path = [] } = await context.params;
  return proxyNotificationRequest(request, path);
}

export const PATCH = proxy;
export const DELETE = proxy;
