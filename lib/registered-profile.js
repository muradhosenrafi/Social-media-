"use client";

import { useSelector } from "react-redux";

const EVENT = "dateNexa:userProfile-change";

export function useRegisteredProfile() {
  return useSelector((state) => state.auth.profile);
}

export function saveRegisteredProfile(profile) {
  try {
    if (profile) localStorage.setItem("dateNexa:userProfile", JSON.stringify(profile));
    else localStorage.removeItem("dateNexa:userProfile");
  } catch {}
  window.dispatchEvent(new CustomEvent(EVENT, { detail: profile || null }));
}

export function clearRegisteredProfile() {
  try { localStorage.removeItem("dateNexa:userProfile"); } catch {}
  window.dispatchEvent(new CustomEvent(EVENT, { detail: null }));
}
