"use client";

import {useTranslation} from "react-i18next";
import {Button} from "@/components/ui/button";
import {Card,CardHeader,CardTitle,CardDescription,CardContent} from "@/components/ui/card";
import {Progress} from "@/components/ui/progress";
import {useClasses} from "../classes/hooks/use-classes";
import {format} from "../classes/schedule";
import {days,iso,type Journal,type Phase} from "./model";
import {daily,average,fraction,units} from "./tracking";
import {phaseWeek,PhaseWeekHeader} from "./phase-week";
import {heading} from "./goal-charts";
import {EmptyArt} from "@/components/common/empty-art";

export function PhaseHabits({j,phase,date,today,choose,openDay}:{
  j:Journal;phase:Phase;date:number;today:number;choose:(d:number)=>void;openDay:(d:number)=>void
}){
  const {tr,locale}=useClasses();
  const {t}=useTranslation();
  const {selected,start,end}=phaseWeek(phase,date);
  const rows=days(start,end).map(d=>({d,...daily(j,d)}));
  const due=rows.filter(r=>r.d<=today);
  const planned=due.flatMap(r=>r.habits);
  const logged=planned.filter(h=>h.value!=null);
  const score=average(due.flatMap(r=>r.habitScore==null?[]:[r.habitScore]));
  const keys=Array.from(new Set(rows.flatMap(r=>r.habits.map(h=>h.key))));
  const current=rows.find(r=>r.d===selected)!;
  const label=(key:string)=>Object.hasOwn(units,key)?t("home.daily."+key):key;
  const number=new Intl.NumberFormat(locale,{maximumFractionDigits:2});
  const missing=tr("Chưa ghi","Not logged","未記録");
  const future=tr("Sắp tới","Upcoming","予定");
  const off=tr("Không có lịch","Not scheduled","予定なし");
  const met=tr("Đạt mục tiêu","Target met","達成");
  const empty=tr("Chưa có kế hoạch thói quen","No habit plan","習慣の計画なし");
  return <>
    <Card>
      <PhaseWeekHeader {...{phase,date,today,choose}}/>
      <CardContent className="grid gap-3 sm:grid-cols-3">
        <div><CardDescription>{tr("Tuân thủ trên dữ liệu đã ghi","Adherence on logged days","記録日の達成率")}</CardDescription><strong>{score==null?"—":Math.round(score*100)+"%"}</strong></div>
        <div><CardDescription>{tr("Đã ghi / Đến hạn","Logged / Due","記録済み / 対象")}</CardDescription><strong>{planned.length?logged.length+" / "+planned.length:"—"}</strong></div>
        <div><CardDescription>{met}</CardDescription><strong>{logged.length?logged.filter(h=>h.value>=h.target).length+" / "+logged.length:"—"}</strong></div>
      </CardContent>
      <CardContent className="space-y-2">
        <div className="grid grid-cols-7 gap-1">{rows.map(({d})=>
          <Button key={d} className="px-1" variant={d===selected?"default":"outline"} aria-pressed={d===selected} onClick={()=>choose(d)}>
            <span className="hidden sm:block">{format(d,locale,{weekday:"short"})}</span>{iso(d).slice(8)}
          </Button>)}</div>
        {keys.map(key=><div key={key} className="space-y-2">
          <CardDescription>{label(key)}</CardDescription>
          <div className="grid grid-cols-7 gap-1">{rows.map(({d,habits})=>{
            const h=habits.find(item=>item.key===key);
            const value=!h||d>today||h.value==null?null:Math.floor(100*fraction(h.value,h.target));
            const state=!h?off:d>today?future:value==null?missing:value+"%";
            const title=iso(d)+" · "+label(key)+" · "+state;
            return <Button key={d} className="px-1 text-xs" size="sm" title={title} aria-label={title} onClick={()=>choose(d)}
              variant={value===100?"default":value!=null?"secondary":h?"outline":"ghost"}>
              {value!=null?value+"%":!h?"·":d>today?"…":"—"}
            </Button>;
          })}</div>
        </div>)}
        {keys.length?<CardDescription>— {missing}　… {future}　· {off}</CardDescription>:<EmptyArt text={rows.some(r=>r.targets)?off:empty}/>}
      </CardContent>
    </Card>
    <Card>
      <CardHeader><CardTitle className={heading}>{iso(selected)} · {tr("Thói quen & phục hồi","Habits & recovery","習慣・回復")}</CardTitle></CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {!current.habits.length&&<CardDescription>{current.targets?off:empty}</CardDescription>}
        {current.habits.map(({key,value,target,unit})=>{
          const recorded=selected<=today&&value!=null;
          return <div key={key} className="space-y-2">
            <CardDescription>{label(key)}</CardDescription>
            <strong>{recorded?number.format(value):"—"} / {number.format(target)} {unit}</strong>
            {recorded&&<Progress value={100*fraction(value,target)}/>}
            <CardDescription>{selected>today?future:!recorded?missing:value>=target?met:
              tr("Còn thiếu","Remaining","残り")+" "+number.format(target-value)+" "+unit}</CardDescription>
          </div>;
        })}
      </CardContent>
      {selected<=today&&<CardContent className="flex justify-end"><Button onClick={()=>openDay(selected)}>{tr("Mở nhật ký thói quen","Open habits journal","習慣記録を開く")} →</Button></CardContent>}
    </Card>
  </>;
}
