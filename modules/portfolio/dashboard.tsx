"use client";

import {useEffect,useMemo,useState, type ReactNode} from "react";
import {useParams} from "next/navigation";
import {DashboardLayout} from "@/components/layout/dashboard-layout";
import {useProfileStore} from "@/modules/member/profile/hooks/useProfile";
import {DemoMember} from "@/stores/demo-member";
import {leaveDemo} from "./exit";
import {PortfolioData} from "./portfolio";
import {demoUser} from "./identity";
import {type Role, type PreviewData} from "./data";
import type {memberProfile} from "@/lib/member-profile";

export function DemoDashboard({role,children}:{role:Role;children:ReactNode}) {
  const {locale}=useParams<{locale:string}>();
  const [data,setData]=useState<PreviewData & {preferences:ReturnType<typeof memberProfile>}>();
  const session=useMemo(()=>demoUser(role),[role]);
  const profile=useProfileStore(state=>state.profile);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let active=true;
    async function init(){
      const {loadDemo}=await import("./browser");
      const result=await loadDemo(role);
      if(active)setData(result);
    }
    init().catch(()=>{if(active)setFailed(true)});
    return ()=>{active=false};
  },[role]);
  if(failed)return <main className="p-10"><p role="alert" className="text-destructive">Demo unavailable</p><button onClick={()=>leaveDemo(locale,true)}>← Demo</button></main>;
  if(!data)return <div role="status" className="m-8 h-60 animate-pulse rounded-xl bg-muted"/>;
  const member=profile?.id===session.id ? {...session,name:profile.name,avatar:profile.avatar} : session;
  return <DemoMember.Provider value={member}>
    <DashboardLayout session={session} preferences={data.preferences}>
      <PortfolioData.Provider value={data}>{children}</PortfolioData.Provider>
    </DashboardLayout>
  </DemoMember.Provider>;
}
