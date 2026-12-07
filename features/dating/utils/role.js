import { ROLE_LABELS } from "../constants";

export function resolveAccountRole(profile) {
  return profile?.accountType === "partner" ? "partner" : "client";
}

export function getRoleLabel(role) {
  return ROLE_LABELS[role] || ROLE_LABELS.client;
}

export function resolveProfileSummary(profile) {
  const name =
    `${profile?.firstName || ""} ${profile?.lastName || ""}`.trim() ||
    profile?.username ||
    "সদস্য";
  return {
    name,
    avatar: profile?.avatar || profile?.profileImage || null,
    role: resolveAccountRole(profile),
  };
}
