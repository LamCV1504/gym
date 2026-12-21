"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";

export function useClasses() {
  const { locale } = useParams<{ locale: string }>();
  const user = useAuthStore(s => s.user);
  const key = user?.role === "member" ? "faliz:classes:v1:" + user.id : "";
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 15000);
    window.addEventListener("focus", tick);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      window.removeEventListener("focus", tick);
    };
  }, []);
  const tr = (vi: string, en: string, ja: string) => locale === "vi" ? vi : locale === "ja" ? ja : en;
  return { now, locale, tr, key };
}

export type Translate = ReturnType<typeof useClasses>["tr"];
