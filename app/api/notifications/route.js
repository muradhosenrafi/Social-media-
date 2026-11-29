import { proxyNotificationRequest } from "./proxy.js";

export async function GET(request) { return proxyNotificationRequest(request); }
