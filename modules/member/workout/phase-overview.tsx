"use client";
import {ChevronLeft,ChevronRight} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Card,CardHeader,CardTitle,CardContent,CardDescription} from "@/components/ui/card";
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from "@/components/ui/select";

import {GradientBadge} from "@/components/common/gradient-badge";
import {day,format,monday} from "../classes/schedule";
import {useClasses} from "../classes/hooks/use-classes";
import {adherenceStats} from "./journal-panels";
import {activePhases,days,iso,scheduled,sets,status,volume,type Journal,type Phase} from "./model";
import {EmptyArt} from "@/components/common/empty-art";
import {goalSurface} from "./goals";
import {GoalTimeline,heading} from "./goal-charts";
import {Analytics} from "./analytics";

type Context={j:Journal;phase:Phase;today:number};
const pct=(v:number|null)=>v==null?"—":Math.round(v*100)+"%";

export function PhaseHeader({j,phase,today,select}:Context&{select:(d:number)=>void}){
  const {tr,locale}=useClasses();
  const archive=j.history?.find(h=>h.starts.includes(phase.start));
  const goal=archive?.goal??j.goal;
  const list=archive?j.phases.filter(p=>archive.starts.includes(p.start)):activePhases(j);
  const index=list.indexOf(phase);
  const end=archive?.closed??today;
  const future=end<phase.start,ended=!!archive||phase.end<end;
  const range=days(phase.start,phase.end);
  const past=range.filter(d=>d<=end);
  const {completed,adherence}=adherenceStats(j,past);
  const burned=past.flatMap(d=>j.logs[d]?.burned??[]);
  const kpis=[
    [tr("Buổi theo lịch","Scheduled sessions","予定回数"),completed+"/"+range.filter(d=>scheduled(phase,d)).length],
    [tr("Tuân thủ","Adherence","達成率"),pct(adherence)],
    [tr("Khối lượng","Volume","総負荷"),future?"—":past.reduce((n,d)=>n+volume(sets(j.logs[d])),0).toLocaleString(locale)+" kg"],
    [tr("Tiêu hao","Burned","消費"),burned.length?burned.reduce((a,b)=>a+b,0).toLocaleString(locale)+" kcal":"—"]
  ];
  return <Card className={goalSurface}>
    <CardContent className="flex flex-wrap items-center justify-between gap-2">
      <CardTitle className={heading}>{tr("Giai đoạn","Phase","フェーズ")} {index+1}/{list.length} · {goal?.name}</CardTitle>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label={tr("Giai đoạn trước","Previous phase","前へ")} disabled={!index} onClick={()=>select(list[index-1].start)}><ChevronLeft/></Button>
        <Select value={String(phase.start)} onValueChange={v=>{if(v)select(Number(v))}}>
          <SelectTrigger aria-label={tr("Chọn giai đoạn","Select phase","フェーズ選択")}><SelectValue>{phase.goal}</SelectValue></SelectTrigger>
          <SelectContent>{list.map((p,i)=><SelectItem key={p.start} value={String(p.start)}>{i+1} · {p.goal}</SelectItem>)}</SelectContent>
        </Select>
        <Button variant="ghost" size="icon" aria-label={tr("Giai đoạn sau","Next phase","次へ")} disabled={index>=list.length-1} onClick={()=>select(list[index+1].start)}><ChevronRight/></Button>
      </div>
    </CardContent>
    <CardContent className="flex flex-wrap items-center gap-2">
      <h1 className="text-2xl font-semibold">{phase.goal}</h1>
      <GradientBadge variant={ended?"default":future?"default":"warning"}>{ended?tr("Đã kết thúc","Ended","終了"):future?tr("Sắp tới","Upcoming","予定"):tr("Đang tập","Active","進行中")}</GradientBadge>
      <GoalTimeline goal={phase} until={ended?Math.min(end,phase.end):end} archived={ended}/>
    </CardContent>
    <CardContent className="grid grid-cols-2 gap-3 xl:grid-cols-4">{kpis.map(([label,value])=><div key={label}>
      <CardDescription>{label}</CardDescription><strong className="text-2xl font-semibold">{value}</strong>
    </div>)}</CardContent>
  </Card>
}

export function PhaseOverview({j,phase,today,labels,openDay,body,metrics}:Context&{
  labels:Record<string,string>;openDay:(d:number)=>void;body:()=>void;metrics:React.ReactNode
}){
  const {tr,locale}=useClasses();
  const until=j.history?.find(h=>h.starts.includes(phase.start))?.closed??today;
  const weeks=days(phase.start,phase.end).filter((_,i)=>i%7===0);
  const first=monday(phase.start);
  const current=days(phase.start,Math.min(until,phase.end));
  const data=current.some(d=>j.body[d]||j.logs[d]);
  const rows=[tr("Tập luyện","Training","運動"),tr("Dinh dưỡng","Nutrition","栄養"),tr("Thói quen","Habits","習慣")];
  return <>
    <div className="grid min-w-0 items-stretch gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Card><CardHeader><CardTitle className={heading}>{tr("Xu hướng hiệu suất","Performance trend","実績推移")}</CardTitle></CardHeader>
        <CardContent>{data?<Analytics journal={j} phase={phase} today={until} tr={tr} locale={locale}/>:<EmptyArt text={tr("Chưa có dữ liệu trong giai đoạn này.","No records in this phase.","記録がありません")}/>}</CardContent>
      </Card>
      <Card><CardHeader><CardTitle className={heading}>{tr("Thành phần cơ thể","Body composition","体組成")}</CardTitle>
        <CardDescription>{tr("Ban đầu → Gần nhất / Mục tiêu","Start → Latest / Target","開始 → 最新 / 目標")}</CardDescription></CardHeader>
        <CardContent className="space-y-4">{metrics}</CardContent>
        <CardContent className="mt-auto flex justify-end"><Button variant="outline" onClick={body}>InBody & Photos →</Button></CardContent>
      </Card>
    </div>
    <Card><CardHeader><CardTitle className={heading}>{tr("Tuân thủ từng tuần","Weekly adherence","週間達成率")}</CardTitle></CardHeader>
      <CardContent className="grid grid-cols-2 gap-3 xl:grid-cols-4">{weeks.map((start,i)=>{
        const end=Math.min(phase.end,start+6*day);
        const scores=adherenceStats(j,days(start,Math.min(until,end)));
        return <div key={start} className="space-y-2">
          <strong>{tr("Tuần","Week","週")} {i+1}</strong>
          <CardDescription>{iso(start).slice(5)} → {iso(end).slice(5)}</CardDescription>
          {[scores.training,scores.nutrition,scores.recovery].map((v,n)=><div key={n} className="flex flex-wrap items-center justify-between gap-2">
            <CardDescription>{rows[n]}</CardDescription>
            <GradientBadge variant={v==null?"default":v>=.85?"success":v>=.6?"warning":"danger"}>{pct(v)}</GradientBadge>
          </div>)}
        </div>
      })}</CardContent>
    </Card>
    <Card><CardHeader><CardTitle className={heading}>{tr("Lịch tập","Training calendar","運動カレンダー")}</CardTitle>
      <CardDescription>{tr("Chọn ngày để mở nhật ký.","Select a date to open the journal.","日付を選択")}</CardDescription></CardHeader>
      <CardContent className="grid grid-cols-7 gap-1">
        {days(first,first+6*day).map(d=><CardDescription key={d}>{format(d,locale,{weekday:"short"})}</CardDescription>)}
        {days(first,phase.end).map(d=>{
          if(d<phase.start)return <span key={d}/>;
          const state=status(j,d,until);
          return <Button key={d} title={iso(d)+" · "+labels[state]} disabled={d>until}
            variant={state==="completed"?"default":state==="rest"?"ghost":state==="partial"||state==="active"?"secondary":"outline"}
            className={"h-auto flex-col px-1 py-2 "+(state==="missed"?"text-destructive":"")}
            onClick={()=>openDay(d)}><span className="hidden sm:block">{iso(d).slice(5)}</span><span className="sm:hidden">{iso(d).slice(8)}</span><small className="hidden sm:block">{labels[state]}</small></Button>
        })}
      </CardContent>
    </Card>
  </>
}


