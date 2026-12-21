"use client";

import { usePathname, useRouter } from "next/navigation";
import { defaultLocale, locales, type Locale } from "./types";

export function useLocaleSwitcher() {
  const pathname = usePathname();
  const router = useRouter();
  const currentLocale = locales.find(locale => locale === pathname.split("/")[1]) ?? defaultLocale;

  function changeLocale(locale: Locale) {
    document.cookie = `NEXT_LOCALE=${locale}; Path=/; SameSite=Lax`;
    router.replace(`/${locale}${pathname.slice(currentLocale.length + 1)}${window.location.search}${window.location.hash}`);
  }

  return { currentLocale, changeLocale };
}
