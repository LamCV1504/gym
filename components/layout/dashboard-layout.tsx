"use client";

import { AiFloatingButton } from "@/components/common/ai-agent/AiFloatingButton";
import { Sidebar } from "@/components/layout/sidebar";
import { TopActions } from "@/components/layout/top-action";
import { SidebarProvider } from "@/context/sidebar-context";

export function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />

        <main className="flex-1 relative overflow-y-auto max-w-full mx-auto transition-all duration-300 px-8">
          <TopActions />
          <div className="py-4 ">{children}</div>
        </main>

        <AiFloatingButton />

      </div>
    </SidebarProvider>
  );
}
