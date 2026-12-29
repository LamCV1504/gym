"use client";

import {useEffect,useState, type ReactNode} from "react";
import {useParams} from "next/navigation";
import {DashboardLayout} from "@/components/layout/dashboard-layout";
import {DemoMember} from "@/stores/demo-member";
import {leaveDemo} from "./exit";
import {PortfolioData} from "./portfolio";
import {demoUser} from "./identity";
import {type Role, type PreviewData} from "./data";
import {seedDemo} from "@/app/[locale]/demo/seed";
import {sessions,midnight,day} from "@/modules/member/classes/schedule";
import {membershipApi} from "@/modules/member/membership/api";

export function DemoDashboard({role,children}:{role:Role;children:ReactNode}) {
  const {locale}=useParams<{locale:string}>();
  const [data,setData]=useState<PreviewData>();
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let active=true;
    async function init(){
      const {loadDemo}=await import("./browser");
      const result=await loadDemo(role);
      const {id}=demoUser(role);
      seedDemo(id);
      const key="faliz:account:v1:"+id;
      if(!localStorage.getItem(key)){
        const account=await membershipApi.get(id);
        const today=midnight(Date.now());
        const booked=[...sessions(today),...sessions(today+day)].filter(s=>s.start>Date.now() && s.remaining).slice(0,2);
        account.bookings=Object.fromEntries(booked.map(s=>[s.id,"legacy"]));
        account.events=booked.map((s,i)=>({action:"book",session:s.id,date:today-(i+1)*day,source:"Plus",snapshot:s}));
        localStorage.setItem(key,JSON.stringify(account));
      }
      if(active)setData(result);
    }
    init().catch(()=>{if(active)setFailed(true)});
    return ()=>{active=false};
  },[role]);
  if(failed)return <main className="p-10"><p role="alert" className="text-destructive">Demo unavailable</p><button onClick={()=>leaveDemo(locale,true)}>← Demo</button></main>;
  if(!data)return <div role="status" className="m-8 h-60 animate-pulse rounded-xl bg-muted"/>;
  const session={...demoUser(role),name:data.name};
  const profile={...session,email:role+"@example.com",yearOfBirth:1998,height:176,weight:70.72,bodyFat:18.4,goal:"gain_muscle" as const,targetWeight:69};
  return <DemoMember.Provider value={{...session,role:"member"}}>
    <DashboardLayout session={session} preferences={{profile,revision:0,locale:null,mode:null}}>
      <PortfolioData.Provider value={data}>{children}</PortfolioData.Provider>
    </DashboardLayout>
  </DemoMember.Provider>;
}
