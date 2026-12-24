"use client";

import {ChevronLeft,ChevronRight} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Card,CardHeader,CardTitle,CardContent,CardDescription} from "@/components/ui/card";
import {GradientBadge} from "@/components/common/gradient-badge";
import {day,format} from "../classes/schedule";
import {useClasses} from "../classes/hooks/use-classes";
import {best,days,iso,plan,scheduled,sets,status,targetsAt,volume,type Journal,type Phase,type Row} from "./model";
import {heading} from "./goal-charts";

function describe(rows:Row[]){
  const groups=new Map<string,number>();
  for(const row of rows){
    const key=row.reps+" reps · "+row.kg+" kg";
    groups.set(key,(groups.get(key)??0)+1);
  }
  return Array.from(groups,([key,n])=>n+" × "+key).join(" / ")||"—";
}

export function PhaseTraining({j,phase,today,date,choose,openDay,labels}:{
  j:Journal;phase:Phase;today:number;date:number;choose:(d:number)=>void;
  openDay:(d:number)=>void;labels:Record<string,string>
}){
  const {tr,locale}=useClasses();
  const selected=Math.max(phase.start,Math.min(date,phase.end));
  const week=Math.floor((selected-phase.start)/(7*day));
  const start=phase.start+week*7*day;
  const end=Math.min(phase.end,start+6*day);
  const range=days(start,end);
  const scheduledDays=range.filter(d=>scheduled(phase,d));
  const completed=scheduledDays.filter(d=>d<=today&&j.logs[d]?.finished);
  const targets=targetsAt(phase,selected);
  const index=(selected-start)/day;
  const planned=plan(phase,selected);
  const log=selected<=today?j.logs[selected]:undefined;
  const done=sets(log);
  const names=[...new Set([...planned,...log?.rows??[]].map(r=>r.name))];
  const phaseSets=days(phase.start,Math.min(today,selected)).flatMap(d=>sets(j.logs[d]));
  const state=status(j,selected,today);
  const session=[
    [tr("Thời lượng","Duration","時間"),log?.minutes,targets?.duration[index],"min"],
    ["Cardio",log?.cardio,targets?.aerobic[index],"min"],
    [tr("Tiêu hao","Burned","消費"),log?.burned,targets?.burn[index],"kcal"],
    [tr("Khối lượng","Volume","総負荷"),log?volume(done):null,volume(planned),"kg"]
  ] as const;
  return <>
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className={heading}>{tr("Tuần","Week","週")} {week+1} · {iso(start)} → {iso(end)}</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" aria-label={tr("Tuần trước","Previous week","前週")} disabled={start===phase.start} onClick={()=>choose(selected-7*day)}><ChevronLeft/></Button>
            {today>=phase.start&&today<=phase.end&&<Button variant="secondary" onClick={()=>choose(today)}>{tr("Hôm nay","Today","今日")}</Button>}
            <Button variant="outline" size="icon" aria-label={tr("Tuần sau","Next week","翌週")} disabled={end===phase.end} onClick={()=>choose(Math.min(phase.end,selected+7*day))}><ChevronRight/></Button>
          </div>
        </div>
        <CardDescription>{completed.length}/{scheduledDays.length} {tr("buổi theo lịch","scheduled sessions","予定回数")} · {tr("Tăng tải","Load increase","増量")} +{targets?.increase??0} kg/{tr("tuần","week","週")}</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-7 gap-1">{range.map(d=>{
        const label=labels[status(j,d,today)];
        return <Button key={d} className="h-auto flex-col px-1 py-2" aria-pressed={d===selected}
          title={iso(d)+" · "+label} variant={d===selected?"default":scheduled(phase,d)?"outline":"ghost"} onClick={()=>choose(d)}>
          {format(d,locale,{weekday:"short"})} <strong>{iso(d).slice(8)}</strong>
          <small className="hidden xl:block">{label}</small>
        </Button>
      })}</CardContent>
    </Card>
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className={heading}>{iso(selected)} · {planned.length?done.length+"/"+planned.length:done.length} sets</CardTitle>
          <GradientBadge variant={state==="completed"?"success":state==="missed"?"danger":"default"}>{labels[state]}</GradientBadge>
        </div>
        <CardDescription>{tr("Thực tế / Kế hoạch","Actual / Planned","実績 / 計画")}</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {session.map(([title,value,target,unit])=><div key={title}><CardDescription>{title}</CardDescription>
          <strong>{value??"—"}</strong> / {target||"—"} {unit}</div>)}
      </CardContent>
      {names.map(name=>{
        const rows=planned.filter(r=>r.name===name);
        const actual=done.filter(r=>r.name===name);
        const rests=[...new Set(rows.map(r=>r.rest).filter(n=>n!=null))];
        const pr=best(phaseSets,name);
        return <CardContent key={name}>
          <Card size="sm">
            <CardHeader><CardTitle className={heading}>{name}</CardTitle>
              <CardDescription>{tr("Nghỉ","Rest","休憩")} {rests.length?rests.join(" / ")+"s":"—"} · {tr("PR giai đoạn","Phase PR","フェーズ最高")} {pr?pr+" kg":"—"}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <div><CardDescription>{tr("Kế hoạch","Planned","計画")}</CardDescription>{describe(rows)}</div>
              <div><CardDescription>{tr("Đã tập","Completed","実績")}</CardDescription><strong>{describe(actual)}</strong></div>
            </CardContent>
          </Card>
        </CardContent>
      })}
      {!names.length&&<CardContent><CardDescription>{tr("Không có bài tập theo lịch.","No exercises scheduled.","予定種目なし")}</CardDescription></CardContent>}
      {selected<=today&&<CardContent className="flex justify-end"><Button onClick={()=>openDay(selected)}>{tr("Mở nhật ký","Open journal","日誌を開く")} →</Button></CardContent>}
    </Card>
  </>;
}
