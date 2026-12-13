"use client";

import { useState } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { TopActions } from "@/components/layout/top-action";
import { RightChatRail, type ChatPanel } from "@/components/layout/right-chat-rail";
import { SidebarProvider } from "@/context/sidebar-context";

export function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [expandedChat, setExpandedChat] = useState<ChatPanel>(null);

  return (
    <SidebarProvider>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />

        <main className="flex-1 relative overflow-y-auto max-w-full mx-auto transition-all duration-300 px-8">
          <TopActions messagesOpen={expandedChat === "group"} onOpenMessages={() => setExpandedChat(expandedChat === "group" ? null : "group")} />
          <div className="pb-4 pt-20">{children}</div>
        </main>

        <RightChatRail expanded={expandedChat} onExpandedChange={setExpandedChat} />

      </div>
    </SidebarProvider>
  );
}
