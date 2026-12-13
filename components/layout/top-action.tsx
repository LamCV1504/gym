"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronDown, Globe, MessageCircle, Moon, Sun } from "lucide-react";
import { useState } from "react";
import { locales, defaultLocale } from "@/i18n/types";
import { useAuthStore } from "@/stores/auth-store";
import { useTheme } from "@/theme/use-theme";

export function TopActions({
  onOpenMessages,
  messagesOpen,
}: {
  onOpenMessages: () => void;
  messagesOpen: boolean;
}) {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const { mode, setMode } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const currentLocale = locales.find((locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`) ?? defaultLocale;

  function changeLocale(locale: (typeof locales)[number]) {
    document.cookie = `NEXT_LOCALE=${locale}; Path=/; SameSite=Lax`;
    router.replace(`/${locale}${pathname.replace(/^\/(en|vi|ja)(?=\/|$)/, "")}`);
  }

  function signOut() {
    document.cookie = "accessToken=; Path=/; Max-Age=0; SameSite=Lax";
    document.cookie = "role=; Path=/; Max-Age=0; SameSite=Lax";
    logout();
    router.replace(`/${currentLocale}/login`);
  }

  return (
    <>
      <div className="absolute left-8 top-4 hidden sm:block">
        <p className="text-sm font-semibold text-foreground">Hey, {user?.name ?? "Member"}</p>
        <p className="text-xs capitalize text-muted-foreground">{user?.role}</p>
      </div>

      <div className="fixed right-4 top-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-1.5 sm:right-6 sm:gap-2">
        <details className="relative group">
          <summary className="flex size-9 cursor-pointer list-none items-center justify-center rounded-xl border border-border bg-card/95 text-muted-foreground shadow-md backdrop-blur-xl hover:bg-accent hover:text-foreground sm:size-10 [&::-webkit-details-marker]:hidden" aria-label="Language">
            <Globe size={18} />
          </summary>
          <div className="absolute right-0 top-11 z-10 min-w-28 rounded-xl border border-border bg-popover p-1 shadow-xl">
            {locales.map((locale) => (
              <button key={locale} type="button" onClick={() => changeLocale(locale)} className={`block w-full rounded-lg px-3 py-2 text-left text-sm uppercase hover:bg-accent ${locale === currentLocale ? "text-primary-text" : "text-popover-foreground"}`}>
                {locale}
              </button>
            ))}
          </div>
        </details>
        <button type="button" aria-label="Toggle light/dark mode" onClick={() => setMode(mode === "dark" ? "light" : "dark")} className="flex size-9 items-center justify-center rounded-xl border border-border bg-card/95 text-muted-foreground shadow-md backdrop-blur-xl hover:bg-accent hover:text-foreground sm:size-10">
          {mode === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button type="button" aria-label="Open group chat" aria-expanded={messagesOpen} onClick={onOpenMessages} className={`flex size-9 items-center justify-center rounded-xl border border-border bg-card/95 shadow-md backdrop-blur-xl hover:bg-accent sm:size-10 ${messagesOpen ? "text-primary-text" : "text-muted-foreground"}`}>
          <MessageCircle size={18} />
        </button>
        <button type="button" aria-label="Notifications" aria-pressed={notificationsOpen} onClick={() => setNotificationsOpen(!notificationsOpen)} className={`relative flex size-9 items-center justify-center rounded-xl border border-border bg-card/95 shadow-md backdrop-blur-xl hover:bg-accent sm:size-10 ${notificationsOpen ? "text-foreground" : "text-muted-foreground"}`}>
          <Bell size={18} />
          <span className="absolute right-2 top-1.5 size-1.5 rounded-full bg-destructive" aria-hidden />
        </button>
        {user && (
          <details className="relative group">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl border border-border bg-card/95 px-1.5 py-1 shadow-md backdrop-blur-xl hover:bg-accent [&::-webkit-details-marker]:hidden" aria-label="Account menu">
              <Image src={avatarFailed ? "/avatar1.jpg" : user.avatar || "/avatar1.jpg"} alt="" width={32} height={32} unoptimized onError={() => setAvatarFailed(true)} className="size-8 rounded-full object-cover" />
              <span className="block max-w-16 text-left leading-tight sm:max-w-28">
                <span className="block truncate text-sm font-medium text-foreground">{user.name}</span>
                <span className="block text-[11px] capitalize text-muted-foreground">{user.role}</span>
              </span>
              <ChevronDown size={15} className="hidden text-muted-foreground sm:block" />
            </summary>
            <div className="absolute right-0 top-12 z-10 min-w-44 rounded-xl border border-border bg-popover p-1 shadow-xl">
              {user.role === "member" && <Link href={`/${currentLocale}/profile`} className="block rounded-lg px-3 py-2 text-sm text-popover-foreground hover:bg-accent">Profile</Link>}
              <button type="button" onClick={signOut} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-popover-foreground hover:bg-accent">Log out</button>
            </div>
          </details>
        )}
      </div>
    </>
  );
}
