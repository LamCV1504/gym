"use client";
import {Suspense, useEffect, useState} from "react";
import {useSearchParams} from "next/navigation";
import {TooltipProvider} from "@/components/ui/tooltip";
import {MemberHome} from "@/modules/member/home/page";
import Workout from "@/modules/member/workout/dashboard";
import {ClassesTabs} from "@/modules/member/classes/components/tabs/classes-tabs";
import {DemoMember} from "@/stores/demo-member";
import {seedDemo} from "./seed";

export default function Demo(){
  return <Suspense><Preview/></Suspense>;
}
function Preview(){
  const view=useSearchParams().get("view")||"dashboard";
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{seedDemo();setReady(true)});
    return ()=>cancelAnimationFrame(frame);
  },[]);
  function reset(){
    if(!confirm("Restore sample workouts and class bookings on this device?"))return;
    for(const k of Object.keys(localStorage))if(/^faliz:((classes|workout|account):v1|qr):showcase(:|$)/.test(k))localStorage.removeItem(k);
    location.assign(location.pathname);
  }
  return <DemoMember.Provider value={{id:"showcase",name:"Alex Tran",role:"member",gender:"male",phone:"",avatar:"",registeredAt:"2025-01-01"}}>
    <TooltipProvider><main className="max-w-7xl mx-auto px-4 pb-12" onClickCapture={e=>{
      const link=(e.target as Element).closest("a");
      if(!link)return;
      const url=new URL(link.href);
      const target=url.pathname.split("/")[2];
      if(!["workout","classes","home"].includes(target))return;
      e.preventDefault();e.stopPropagation();
      url.searchParams.set("view",target==="home"?"dashboard":target);
      location.assign("?"+url.searchParams);
    }}>
    <nav className="flex items-center flex-wrap gap-4 md:gap-6 py-5 mb-16 text-sm">
      <b className="text-xl italic mr-auto w-full sm:w-auto">Faliz Gym <small className="text-xs font-normal not-italic opacity-70"> / Member demo</small></b>
      {Object.entries({dashboard:"Dashboard",workout:"Workout",classes:"Classes"}).map(([id,title])=>
        <a key={id} className="hover:text-primary-text aria-[current=page]:text-primary-text" aria-current={view===id?"page":undefined} href={"?view="+id}>{title}</a>)}
      <button className="border rounded-full py-1.5 px-3 cursor-pointer" onClick={reset}>Reset demo</button>
    </nav>
    {ready&&(view==="classes"?<ClassesTabs/>:view==="workout"?<Workout/>:<MemberHome/>)}
    </main></TooltipProvider>
  </DemoMember.Provider>;
}
