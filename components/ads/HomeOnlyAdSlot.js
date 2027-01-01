"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import AdSlot from "@/components/ads/AdSlot";

export default function HomeOnlyAdSlot({ placement }) {
  const pathname = usePathname();
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  if (pathname !== "/" || !desktop) return null;
  return <AdSlot placement={placement} />;
}
