"use client";
import { toast } from "sonner";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";

import Image from "next/image";
import Link from "next/link";

import { leaveDemo } from "@/modules/portfolio/exit";
import {
  ChevronDown,
  Globe,
  LogOut,
  Moon,
  Settings,
  Sun,
  User,
} from "lucide-react";
import { useState } from "react";
import { locales } from "@/i18n/types";
import { usePreferences } from "@/modules/member/profile/hooks/use-preferences";
import { useMember } from "@/stores/demo-member";
import { useAuthStore } from "@/stores/auth-store";
import { useMembership } from "@/modules/member/membership/use-membership";

const accountItem =
  "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-popover-foreground hover:bg-accent";

export function TopActions({
  notifications,
  messages,
}: {
  notifications: React.ReactNode;
  messages: React.ReactNode;
}) {
  // const user = useMember();
  const user = useAuthStore((state) => state.user);
  const { query: membership } = useMembership();
  const logout = useAuthStore((state) => state.logout);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const { currentLocale, changeLocale, mode, setMode } = usePreferences();

  async function signOut() {
    if (user?.id.startsWith("showcase-")) return leaveDemo(currentLocale);
    const result = await fetch("/api/session", { method: "DELETE" }).catch(
      () => null,
    );
    if (!result?.ok) {
      toast.error(
        currentLocale === "vi"
          ? "Không thể đăng xuất. Vui lòng thử lại."
          : "Sign out failed. Please retry.",
      );
      return;
    }
    logout();
    window.location.replace(`/${currentLocale}/login`);
  }

  return (
    <>
      <div className="relative z-50 ml-auto flex max-w-full shrink-0 items-center gap-1.5 sm:gap-2">
        <Popover>
          <PopoverTrigger
            render={<Button variant="custom" />}
            className="flex size-9 cursor-pointer list-none items-center justify-center rounded-xl border border-border bg-card/95 text-muted-foreground shadow-md backdrop-blur-xl hover:bg-accent hover:text-foreground sm:size-10 [&::-webkit-details-marker]:hidden"
            aria-label="Language"
          >
            <Globe size={18} />
          </PopoverTrigger>
          <PopoverContent align="end" className="w-auto min-w-32 gap-0 p-1">
            {locales.map((locale) => (
              <Button
                variant="custom"
                key={locale}
                type="button"
                onClick={() => changeLocale(locale)}
                className={`block w-full rounded-lg px-3 py-2 text-left text-sm uppercase hover:bg-accent ${locale === currentLocale ? "text-primary-text" : "text-popover-foreground"}`}
              >
                {locale}
              </Button>
            ))}
          </PopoverContent>
        </Popover>
        <Button
          variant="custom"
          type="button"
          aria-label="Toggle light/dark mode"
          onClick={() => setMode(mode === "dark" ? "light" : "dark")}
          className="flex size-9 items-center justify-center rounded-xl border border-border bg-card/95 text-muted-foreground shadow-md backdrop-blur-xl hover:bg-accent hover:text-foreground sm:size-10"
        >
          {mode === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </Button>
        {messages}
        {notifications}
        {user && (
          <Popover open={accountOpen} onOpenChange={setAccountOpen}>
            <PopoverTrigger
              render={<Button variant="custom" />}
              className="flex items-center gap-2 rounded-xl border border-border bg-card/95 px-1.5 py-1 shadow-md backdrop-blur-xl hover:bg-accent"
              aria-label="Account menu"
            >
              <Image
                src={
                  avatarFailed ? "/avatar1.jpg" : user.avatar || "/avatar1.jpg"
                }
                alt=""
                width={32}
                height={32}
                unoptimized
                onError={() => setAvatarFailed(true)}
                className="size-8 rounded-full object-cover"
              />
              <span className="block max-w-16 text-left leading-tight sm:max-w-28">
                <span className="block truncate text-sm font-medium text-foreground">
                  {user.name}
                </span>
                {(user.role === "member" ||
                  user.id.startsWith("showcase-")) && (
                  <span className="block text-[11px] font-medium text-primary-text">
                    {membership.data?.tier ??
                      (membership.isPending ? "…" : "—")}
                  </span>
                )}
              </span>
              <ChevronDown
                size={15}
                className="hidden text-muted-foreground sm:block"
              />
            </PopoverTrigger>
            <PopoverContent align="end" className="w-44 gap-0 p-1">
              {user.id === "showcase" ? (
                <a href={`/${currentLocale}/home`} className={accountItem}>
                  <LogOut size={16} />
                  Exit demo
                </a>
              ) : (
                <>
                  {user.role === "member" && (
                    <Link
                      href={`/${currentLocale}/profile`}
                      onClick={() => setAccountOpen(false)}
                      className={accountItem}
                    >
                      <User size={16} />
                      Profile
                    </Link>
                  )}
                  {(user.role === "member" ||
                    user.id.startsWith("showcase-")) && (
                    <Link
                      href={`/${currentLocale}/profile`}
                      onClick={() => setAccountOpen(false)}
                      className={accountItem}
                    >
                      <User size={16} />
                      Profile
                    </Link>
                  )}
                  <Link
                    href={`/${currentLocale}/settings`}
                    onClick={() => setAccountOpen(false)}
                    className={accountItem}
                  >
                    <Settings size={16} />
                    Settings
                  </Link>
                  <Button
                    variant="custom"
                    type="button"
                    onClick={signOut}
                    className={accountItem}
                  >
                    <LogOut size={16} />
                    Log out
                  </Button>
                </>
              )}
            </PopoverContent>
          </Popover>
        )}
      </div>
    </>
  );
}
