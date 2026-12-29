"use client";

import { useEffect, useRef, useState } from "react";
import { useAuthStore, type User } from "@/stores/auth-store";
import { useProfileStore } from "@/modules/member/profile/hooks/useProfile";
import type { memberProfile } from "@/lib/member-profile";
import { useTheme } from "@/theme/use-theme";
import { useLocaleSwitcher } from "@/i18n/use-locale-switcher";
import { MobileMenu, Sidebar } from "@/components/layout/sidebar";
import {
  BreadcrumbSlot,
  MemberBreadcrumb,
  scrollContentToTop,
} from "./member-breadcrumb";
import { DemoMember, useMember } from "@/stores/demo-member";
import { previewScreen } from "@/lib/member-preview";
import { usePathname, useSearchParams } from "next/navigation";
import { BookingBell } from "@/modules/member/classes/components/booking-tools";
import { useChatHistory } from "@/modules/chat/conversation";
import { TopActions } from "@/components/layout/top-action";
import {
  ChatMenu,
  RightChatRail,
  type ChatPanel,
} from "@/components/layout/right-chat-rail";
import { SidebarProvider } from "@/context/sidebar-context";
import { TooltipProvider } from "@/components/ui/tooltip";

const sample: User = {
  id: "showcase",
  name: "Demo",
  phone: "",
  avatar: "",
  gender: "male",
  role: "member",
};
const samplePreferences = {
  profile: sample,
  revision: 0,
  locale: null,
  mode: null,
};

export function MemberShell({
  account,
  children,
}: {
  account: {
    session: User;
    preferences: ReturnType<typeof memberProfile>;
  } | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const params = useSearchParams();
  if (params.get("demo") === "1" && previewScreen(pathname)) {
    return (
      <DemoMember.Provider value={sample}>
        <DashboardLayout session={sample} preferences={samplePreferences}>
          {children}
        </DashboardLayout>
      </DemoMember.Provider>
    );
  }
  return account ? (
    <DashboardLayout {...account}>{children}</DashboardLayout>
  ) : (
    children
  );
}

export function DashboardLayout({
  children,
  session,
  preferences,
}: {
  children: React.ReactNode;
  session: User;
  preferences: ReturnType<typeof memberProfile>;
}) {
  const [expandedChat, setExpandedChat] = useState<ChatPanel>(null);
  const chat = useChatHistory();
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const pathname = usePathname();
  const route = pathname.split("/")[2];
  const headerBackdrop = useRef<HTMLDivElement>(null);
  const [breadcrumb, setBreadcrumb] = useState<HTMLDivElement | null>(null);
  const trainerTab = useSearchParams().get("pt");
  useEffect(scrollContentToTop, [pathname, trainerTab]);
  const user = useMember();
  const profileId = useProfileStore((s) => s.profile?.id);
  const { setMode } = useTheme();
  const { currentLocale, changeLocale } = useLocaleSwitcher();
  const [initial] = useState(() => ({ currentLocale, changeLocale, setMode }));
  useEffect(() => {
    const { profile, revision, mode, locale } = preferences;
    useProfileStore.setState({ profile, revision });
    if (session === sample) return;
    if (session.id.startsWith("showcase-")) {
      if (mode) initial.setMode(mode);
      return;
    }
    const gender = profile.gender;
    useAuthStore
      .getState()
      .setUser({
        ...session,
        avatar: profile.avatar,
        name: profile.name,
        gender: gender === "male" || gender === "female" ? gender : undefined,
      });
    if (mode) initial.setMode(mode);
    if (locale && locale !== initial.currentLocale)
      initial.changeLocale(locale);
    function onStorage(event: StorageEvent) {
      if (
        event.key === "auth-storage" &&
        useAuthStore.getState().user?.id === session.id
      ) {
        const next = JSON.parse(event.newValue ?? "null");
        if (next?.state?.user?.id !== session.id) window.location.reload();
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [session, preferences, initial]);
  if (
    profileId !== session.id ||
    user?.id !== session.id ||
    user.role !== session.role
  )
    return null;

  return (
    <SidebarProvider>
      <TooltipProvider delay={300}>
        <div className="flex h-dvh overflow-hidden">
          <Sidebar />

          <div className="relative flex min-w-0 flex-1 flex-col">
            <header className="pointer-events-none relative z-40 flex min-h-20 shrink-0 flex-wrap-reverse items-center gap-x-4 gap-y-2 px-4 py-4 sm:pl-8 sm:pr-6 [&>*:not([aria-hidden])]:pointer-events-auto">
              {route === "home" && (
                <div
                  ref={headerBackdrop}
                  aria-hidden="true"
                  className="dashboard-header-background pointer-events-none absolute inset-0 -z-10 opacity-0 [mask-image:linear-gradient(black_65%,transparent)]"
                />
              )}
              <MobileMenu />
              <TopActions
                notifications={
                  <BookingBell
                    chat={chat}
                    active={
                      expandedChat === "conversation" ? selectedChat : null
                    }
                    onChat={(id) => {
                      setSelectedChat(id);
                      setExpandedChat("conversation");
                    }}
                  />
                }
                messages={
                  <ChatMenu
                    store={chat}
                    expanded={expandedChat}
                    onExpandedChange={setExpandedChat}
                    setSelectedChat={setSelectedChat}
                  />
                }
              />
              <div
                ref={setBreadcrumb}
                className="order-first min-w-0 flex-auto empty:hidden"
              >
                {route !== "home" && route !== "workout" && <MemberBreadcrumb trainerTitle={route === "feeds" && user?.role === "trainer" ? "Community" : undefined} />}
              </div>
            </header>
            {/* Let the home hero extend above its card into the header space. */}
            <div
              id="dashboard-content"
              onScroll={(event) => {
                const backdrop = headerBackdrop.current;
                if (backdrop) {
                  backdrop.style.opacity = String(
                    Math.min(
                      1,
                      Math.max(0, event.currentTarget.scrollTop / 32),
                    ),
                  );
                }
              }}
              className={`min-h-0 flex-1 overflow-x-hidden overflow-y-auto ${route === "home" ? "-mt-20 pt-20" : ""}`}
            >
              {/* Reserve space for the fixed chat rail outside the page padding. */}
              <main className="page-main mr-18 sm:mr-20">
                <BreadcrumbSlot.Provider value={breadcrumb}>
                  {children}
                </BreadcrumbSlot.Provider>
              </main>
            </div>
          </div>

          <RightChatRail
            store={chat}
            selectedChat={selectedChat}
            setSelectedChat={setSelectedChat}
            expanded={expandedChat}
            onExpandedChange={setExpandedChat}
          />
        </div>
      </TooltipProvider>
    </SidebarProvider>
  );
}
