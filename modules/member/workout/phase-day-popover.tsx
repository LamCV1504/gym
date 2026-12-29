"use client";

import type {ReactElement, ReactNode} from "react";
import {useState} from "react";
import {X} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Popover,PopoverContent,PopoverTitle,PopoverTrigger} from "@/components/ui/popover";
import {useClasses} from "../classes/hooks/use-classes";

export function PhaseDayPopover({date,selected=date,choose,children,detail}:{
  date:number;
  selected?:number;
  choose?:(date:number)=>void;
  children:ReactElement;
  detail:{title:ReactNode;body:ReactNode;action:ReactNode};
}){
  const [open,setOpen]=useState(false);
  const {tr}=useClasses();
  return <Popover open={open} onOpenChange={next=>{
    if(next)choose?.(date);
    setOpen(next);
  }}>
    <PopoverTrigger render={children}/>
    {selected===date&&<PopoverContent sideOffset={8}
      className="max-h-[min(78dvh,var(--available-height))] w-[30rem] max-w-[calc(100vw-1.5rem)] gap-0 overflow-hidden rounded-2xl p-0">
      <div className="flex shrink-0 items-center justify-between gap-2 px-4 pt-3">
        <PopoverTitle>{detail.title}</PopoverTitle>
        <Button variant="ghost" size="icon" aria-label={tr("Đóng","Close","閉じる")} onClick={()=>setOpen(false)}><X/></Button>
      </div>
      <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain px-4 py-3">{detail.body}</div>
      {detail.action&&<div className="flex shrink-0 justify-end px-4 pb-4">{detail.action}</div>}
    </PopoverContent>}
  </Popover>;
}
