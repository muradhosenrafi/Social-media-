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
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...options.headers },
      cache: "no-store",
    });
  } catch {
    throw new Error(`Could not reach the verification backend at ${API_URL}. Check that the backend is running, its URL allows this site, and its database connection is available.`);
  }
  const contentType = response.headers.get("content-type") || "unknown content type";
  const body = await response.text();
  let data = {};
  try { data = body ? JSON.parse(body) : {}; } catch {}
  if (!response.ok || data.success === false) {
    const message = typeof data.message === "string" && data.message.trim()
      ? data.message.trim()
      : `Verification service returned HTTP ${response.status} (${contentType}).`;
    throw new Error(message);
  }
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new Error(`Verification service returned an unexpected response (HTTP ${response.status}, ${contentType}).`);
  }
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
