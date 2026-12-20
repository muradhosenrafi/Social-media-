"use client";

import { useCallback, useEffect, useState } from "react";

export function useTheme() {
  const [theme, setThemeState] = useState("light");

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      let saved = "system";
      try {
        saved = localStorage.getItem("theme") || "system";
      } catch {}
      const effective = saved === "system" ? (media.matches ? "dark" : "light") : saved;
      root.dataset.theme = effective;
      setThemeState(effective);
    };
    apply();
    media.addEventListener?.("change", apply);
    return () => media.removeEventListener?.("change", apply);
  }, []);

  const setTheme = useCallback((next) => {
    setThemeState(next);
    document.documentElement.dataset.theme = next === "dark" ? "dark" : "light";
    try {
      localStorage.setItem("theme", next);
    } catch {}
  }, []);

  return { theme, setTheme };
}
