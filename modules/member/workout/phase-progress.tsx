"use client";

import {useId,useState,type ReactNode,type ComponentProps} from "react";
import {Info,type LucideIcon} from "lucide-react";
import {Card,CardContent,CardHeader,CardTitle} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {Hint} from "@/components/ui/tooltip";
import {useClasses} from "../classes/hooks/use-classes";
import {day,format,monday} from "../classes/schedule";
import {days,iso,type Journal,type Phase} from "./model";
import {heading} from "./goal-charts";
import {PhaseDayPopover} from "./phase-day-popover";

export type PhaseProps={
  j:Journal;phase:Phase;today:number;date:number;choose:(d:number)=>void;openDay:(d:number)=>void
};
export type Indicator={
  key:string;label:string;icon:LucideIcon;color:string;value:number|null;target:number|null;unit:string;note:string
};

export function ProgressPanel({title,indicators,defaultKey,children}:{
  title:string;indicators:Indicator[];defaultKey:string;children:(key:string)=>ReactNode
}){
  const {locale,tr}=useClasses();
  const [choice,setChoice]=useState(defaultKey);
  const [preview,setPreview]=useState("");
  const current=indicators.find(item=>item.key===(preview||choice));
  const active=current?.key??defaultKey;
  const number=new Intl.NumberFormat(locale,{maximumFractionDigits:1});
  return <Card>
    <CardHeader><CardTitle className={heading}>{title}</CardTitle></CardHeader>
    <CardContent className="@container">
      <div className="grid items-center gap-5 @4xl:grid-cols-[minmax(17rem,1fr)_minmax(0,2.5fr)]">
        {indicators.length>0&&<div className="border-b pb-4 @4xl:border-r @4xl:border-b-0 @4xl:pr-4 @4xl:pb-0">
          <p className="px-2 pb-2 text-xs text-muted-foreground">{tr("Trung bình ngày đã ghi / Mục tiêu","Logged-day average / Target","記録日の平均 / 目標")}</p>
          <div className="branch-class-list grid max-h-96 gap-2 overflow-y-auto overscroll-contain @lg:grid-cols-2 @4xl:grid-cols-1">
            {indicators.map(({key,label,icon:Icon,color,value,target,unit,note})=>
              <button key={key} type="button" aria-pressed={choice===key} className="cursor-pointer space-y-1.5 rounded-xl border-0 bg-foreground/5 p-2 text-left transition-colors hover:bg-foreground/10 aria-pressed:bg-foreground/10"
                onPointerEnter={e=>{if(e.pointerType==="mouse")setPreview(key)}} onPointerLeave={()=>setPreview("")}
                onClick={()=>setChoice(choice===key?defaultKey:key)}>
                <span className="flex flex-wrap items-center justify-between gap-1">
                  <span className="flex items-center gap-1.5"><Icon size={16} color={color}/>{label}</span>
                  <span className="text-xs tabular-nums text-muted-foreground"><strong className="text-base text-foreground">{value==null?"—":number.format(value)}</strong> / {target==null?"—":number.format(target)} {unit}</span>
                </span>
                <span className="block h-1.5 overflow-hidden rounded-full bg-foreground/10">
                  <span className="block h-full rounded-full" style={{width:target?Math.min(100,100*(value??0)/target)+"%":0,background:`linear-gradient(90deg,${color},color-mix(in srgb,${color} 60%,white))`}}/>
                </span>
                <span className="block text-xs text-muted-foreground">{note}</span>
              </button>)}
          </div>
        </div>}
        <div className="min-w-0 only:col-span-full">{children(active)}</div>
      </div>
    </CardContent>
  </Card>;
}

type Ring={color:string;value:number|null};
function Donut({rings,children}:{rings:Ring[];children:ReactNode}){
  const id=useId();
  const step= rings.length===1?8:24/rings.length;
  const width=step*0.76;
  return <span className="relative grid aspect-square w-full max-w-28 place-items-center self-center justify-self-center">
    <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
      {rings.map(({color,value},i)=>{
        const r=46-i*step;
        return <g key={i} fill="none" strokeWidth={width} transform="rotate(-90 50 50)">
          <defs><linearGradient id={id+i} x2="100%" y2="100%">
            <stop stopColor={color}/><stop offset="1" stopColor={color} stopOpacity=".5"/>
          </linearGradient></defs>
          <circle cx="50" cy="50" r={r} stroke="currentColor" opacity=".09"/>
          {value!=null&&value>0&&<circle cx="50" cy="50" r={r} stroke={`url(#${id+i})`} pathLength="100" strokeLinecap="round" strokeDasharray={Math.min(100,value*100)+" 100"}/>}
        </g>;
      })}
    </svg>
    <span className="flex flex-col items-center text-center text-xs tabular-nums">{children}</span>
  </span>;
}

export type CalendarItem={
  d:number;status:string;icon:LucideIcon;color:string;shade?:number;rings:Ring[];
  center:ReactNode;footer?:ReactNode;description:string
};
export function PhaseCalendar({title,help,items,detail,selected,choose,today}:{
  title:string;help:string;items:CalendarItem[];selected:number;today:number;choose:(d:number)=>void;
  detail:ComponentProps<typeof PhaseDayPopover>["detail"]
}){
  const {tr,locale}=useClasses();
  const first=monday(items[0].d);
  return <Card>
    <CardHeader>
      <div className="flex items-center gap-1">
        <CardTitle className={heading}>{title}</CardTitle>
        <Hint text={help}><Button size="icon" variant="ghost" className="size-7 rounded-full" aria-label={tr("Cách tính","How it works","計算方法")}><Info/></Button></Hint>
      </div>
    </CardHeader>
    <CardContent className="@container">
      <div className="overflow-x-auto overscroll-x-contain pb-1">
        <div className="grid min-w-[49rem] grid-cols-7">
          {days(first,first+6*day).map(d=><div key={d} className="pb-2 text-center text-sm text-muted-foreground">{format(d,locale,{weekday:"short"})}</div>)}
          {items.map(({d,status,icon:Icon,color,shade,rings,center,footer,description},i)=>{
            const label=tr("Ngày","Day","日")+" "+String(i+1).padStart(2,"0");
            const text=[label,iso(d),status,description].filter(Boolean).join(" · ");
            return <PhaseDayPopover key={d} date={d} {...{selected,choose,detail}}>
              <Button variant="custom" title={text} aria-label={text} aria-current={d===today?"date":undefined}
                className="group/date grid h-auto min-w-0 grid-cols-1 grid-rows-[1fr_auto_1fr] items-center gap-1 rounded-none bg-foreground/5 p-2 text-left tabular-nums hover:inset-ring hover:inset-ring-primary/50 aria-expanded:inset-ring-2 aria-expanded:inset-ring-primary"
                style={{gridColumnStart:i===0?1+(d-first)/day:undefined,backgroundColor:shade?`color-mix(in srgb,${color} ${shade}%,transparent)`:undefined}}>
                <span className="w-full min-w-0 self-start">
                  <span className="flex items-center justify-between gap-1 text-[10px] @5xl:text-xs">
                    <span className="shrink-0 text-muted-foreground">{label}</span>
                    <span className="flex min-w-0 items-center gap-1"><Icon className="size-3.5" color={color}/>
                      <span className="hidden truncate @min-[62rem]:inline">{status}</span>
                    </span>
                  </span>
                  <strong className="text-base group-aria-[current=date]/date:text-primary-text">{format(d,locale,{day:"2-digit",month:"2-digit"})}</strong>
                </span>
                {rings.length?<Donut rings={rings}>{center}</Donut>:<span className="grid aspect-square w-full max-w-28 place-items-center justify-self-center text-center text-xs text-muted-foreground">{status}</span>}
                <span className="flex items-center justify-center gap-1.5 text-xs">{footer}</span>
              </Button>
            </PhaseDayPopover>;
          })}
        </div>
      </div>
    </CardContent>
  </Card>;
}
