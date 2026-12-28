"use client";

import Link from "@/components/layout/member-link";
import {createContext, useContext} from "react";
import {createPortal} from "react-dom";
import {usePathname} from "next/navigation";
import {ChevronRight} from "lucide-react";
import {CardDescription} from "@/components/ui/card";
import {Button} from "@/components/ui/button";

export const BreadcrumbSlot = createContext<HTMLElement | null>(null);

export function scrollContentToTop() {
  document.getElementById("dashboard-content")?.scrollTo(0, 0);
}

export function MemberBreadcrumb({journal=false,detail,onBack}:{
  journal?:boolean;detail?:string;onBack?:()=>void
}){
  const slot = useContext(BreadcrumbSlot);
  const [,locale,route]=usePathname().split("/");
  const workout=route==="workout";
  if(!workout&&route!=="membership"&&route!=="classes")return null;
  const title=workout?(journal?"Daily Journal":"Goals & Phases"):route==="membership"?"Membership":"Classes";
  const breadcrumb = <nav aria-label="Breadcrumb">
    <CardDescription className="flex flex-wrap items-center gap-2">
      <Link href={`/${locale}/home`}>Overview</Link>
      <ChevronRight size={14} aria-hidden/>
      {workout?"Workout":"Services"}
      <ChevronRight size={14} aria-hidden/>
      {detail&&onBack?<><Button variant="link" size="sm" onClick={onBack}>{title}</Button>
        <ChevronRight size={14} aria-hidden/></>:null}
      <strong className="min-w-0 truncate" aria-current="page">{detail||title}</strong>
    </CardDescription>
  </nav>;
  return slot ? createPortal(breadcrumb, slot) : breadcrumb;
}
