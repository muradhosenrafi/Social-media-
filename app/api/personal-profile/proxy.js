import { proxyPostRequest } from "../posts/proxy.js";

export function proxyPersonalProfileRequest(request, path = []) {
  return proxyPostRequest(request, path, "personal-profile");
}
