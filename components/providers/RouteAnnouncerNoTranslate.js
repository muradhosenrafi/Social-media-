"use client";

import { useEffect } from "react";

function excludeRouteAnnouncerFromTranslation() {
  const announcers = document.getElementsByTagName("next-route-announcer");
  for (const host of announcers) {
    const announcer = host.shadowRoot?.firstElementChild;
    if (!announcer) continue;
    announcer.setAttribute("translate", "no");
    announcer.classList.add("notranslate");
  }
}

export default function RouteAnnouncerNoTranslate() {
  useEffect(() => {
    excludeRouteAnnouncerFromTranslation();
    const observer = new MutationObserver(excludeRouteAnnouncerFromTranslation);
    observer.observe(document.body, { childList: true });
    return () => observer.disconnect();
  }, []);

  return null;
}
