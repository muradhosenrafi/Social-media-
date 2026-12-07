import { proxyDatingDashboardRequest } from "../proxy.js";

async function proxy(request, context) {
  const { path = [] } = await context.params;
  return proxyDatingDashboardRequest(request, path);
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const PUT = proxy;
export const DELETE = proxy;
