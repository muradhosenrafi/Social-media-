"use client";

import { useMemo, useSyncExternalStore } from "react";

const KEY = "dateflow.verification";
const EVENT = "dateflow:verification";
const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");
const NONE = { status: "none" };

const subscribe = (cb) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};
const getSnapshot = () => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};
const getServerSnapshot = () => null;

export function useVerification() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => {
    try { return raw ? JSON.parse(raw) : NONE; } catch { return NONE; }
  }, [raw]);
}

export function saveVerification(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  window.dispatchEvent(new Event(EVENT));
}

export function resetVerification() {
  saveVerification(NONE);
}

export const isVerified = (record) => record?.status === "verified";

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read the selected image."));
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.readAsDataURL(file);
  });
}

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) throw new Error(data.message || "Could not contact the verification service.");
  return data;
}

export async function loadIdentityStatus() {
  return request("/api/verification/me", { method: "GET" });
}

export async function submitIdentityForReview({ nidFile, faceFile, profile, nidNumber }) {
  const [nidDataUrl, faceDataUrl] = await Promise.all([fileToDataUrl(nidFile), fileToDataUrl(faceFile)]);
  return request("/api/verification/submit", {
    method: "POST",
    body: JSON.stringify({
      name: profile.name,
      birthday: profile.birthday,
      gender: profile.gender,
      nidNumber,
      nidImage: { fileName: nidFile.name, dataUrl: nidDataUrl },
      faceImage: { fileName: faceFile.name, dataUrl: faceDataUrl },
    }),
  });
}
