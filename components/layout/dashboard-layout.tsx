"use client";

import { useEffect,useState } from "react";
import {useAuthStore,type User} from "@/stores/auth-store";
import {useProfileStore} from "@/modules/member/profile/hooks/useProfile";
import type {memberProfile} from "@/lib/member-profile";
import {useTheme} from "@/theme/use-theme";
import {useLocaleSwitcher} from "@/i18n/use-locale-switcher";
import { Sidebar } from "@/components/layout/sidebar";
import { MemberBreadcrumb } from "./member-breadcrumb";
import { usePathname } from "next/navigation";
import { TopActions } from "@/components/layout/top-action";
import { RightChatRail, type ChatPanel } from "@/components/layout/right-chat-rail";
import { SidebarProvider } from "@/context/sidebar-context";
import { TooltipProvider } from "@/components/ui/tooltip";

export function DashboardLayout({
  children,
  session,
  preferences,
}: {
  children: React.ReactNode;
  session:User;
  preferences:ReturnType<typeof memberProfile>;
}) {
  const [expandedChat, setExpandedChat] = useState<ChatPanel>(null);
  const services = ["membership","classes"].includes(usePathname().split("/")[2]);
  const user=useAuthStore(s=>s.user);
  const profileId=useProfileStore(s=>s.profile?.id);
  const {setMode}=useTheme();
  const {currentLocale,changeLocale}=useLocaleSwitcher();
  const [initial]=useState(()=>({currentLocale,changeLocale,setMode}));
  useEffect(()=>{
    const {profile,revision,mode,locale}=preferences;
    useProfileStore.setState({profile,revision});
    const gender=profile.gender;
    useAuthStore.getState().setUser({...session,name:profile.name,gender:gender==="male"||gender==="female"?gender:undefined});
    if(mode)initial.setMode(mode);
    if(locale&&locale!==initial.currentLocale)initial.changeLocale(locale);
    function onStorage(event:StorageEvent){
      if(event.key==="auth-storage"&&useAuthStore.getState().user?.id===session.id){
        const next=JSON.parse(event.newValue??"null");
        if(next?.state?.user?.id!==session.id)window.location.reload();
      }
    }
    window.addEventListener("storage",onStorage);
    return ()=>window.removeEventListener("storage",onStorage);
  },[session,preferences,initial]);
  if(profileId!==session.id||user?.id!==session.id||user.role!==session.role)return null;

  return (
    <SidebarProvider>
      <TooltipProvider delay={300}>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />

        <main className="flex-1 relative overflow-y-auto max-w-full mx-auto transition-all duration-300 px-8">
          <TopActions messagesOpen={expandedChat === "group"} onOpenMessages={() => setExpandedChat(expandedChat === "group" ? null : "group")} />
          <div className="pb-4 pt-20">{services?<div className="space-y-4"><MemberBreadcrumb/>{children}</div>:children}</div>
        </main>

        <RightChatRail expanded={expandedChat} onExpandedChange={setExpandedChat} />

      </div>
      </TooltipProvider>
    </SidebarProvider>
  );
}
