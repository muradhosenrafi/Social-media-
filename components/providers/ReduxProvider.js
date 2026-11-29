"use client";

import { useEffect, useRef } from "react";
import { Provider } from "react-redux";
import { clearProfile, setProfile } from "@/store/authSlice";
import { makeStore } from "@/store/store";
import { saveVerification } from "@/lib/verification";

const PROFILE_KEY = "dateNexa:userProfile";
const PROFILE_EVENT = "dateNexa:userProfile-change";
const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");

export default function ReduxProvider({ children }) {
  const storeRef = useRef(null);
  if (!storeRef.current) storeRef.current = makeStore();

  useEffect(() => {
    const store = storeRef.current;
    const persist = () => {
      const profile = store.getState().auth.profile;
      try {
        if (profile) localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
        else localStorage.removeItem(PROFILE_KEY);
      } catch {}
    };
    const unsubscribe = store.subscribe(persist);
    const onProfile = (event) => {
      if (event.detail) store.dispatch(setProfile(event.detail));
      else store.dispatch(clearProfile());
    };
    const onStorage = (event) => {
      if (event.key !== PROFILE_KEY) return;
      try {
        store.dispatch(event.newValue ? setProfile(JSON.parse(event.newValue)) : clearProfile());
      } catch {
        store.dispatch(clearProfile());
      }
    };
    window.addEventListener(PROFILE_EVENT, onProfile);
    window.addEventListener("storage", onStorage);

    try {
      const saved = localStorage.getItem(PROFILE_KEY);
      if (saved) store.dispatch(setProfile(JSON.parse(saved)));
    } catch {
      store.dispatch(clearProfile());
    }

    let active = true;
    fetch(`${API_URL}/api/auth/me`, { credentials: "include", cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (active && data?.success && data.user) {
          store.dispatch(setProfile(data.user));
          fetch(`${API_URL}/api/verification/me`, { credentials: "include", cache: "no-store" })
            .then((response) => response.ok ? response.json() : null)
            .then((verification) => {
              if (active && verification?.success) saveVerification({ status: verification.status, at: verification.submittedAt || verification.reviewedAt || null, reviewNote: verification.reviewNote || "" });
            })
            .catch(() => {});
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener(PROFILE_EVENT, onProfile);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return <Provider store={storeRef.current}>{children}</Provider>;
}
