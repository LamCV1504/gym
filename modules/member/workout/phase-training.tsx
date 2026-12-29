"use client";
import {trainingDay} from "./training-day";
import {Info} from "lucide-react";
import {Hint} from "@/components/ui/tooltip";
import {useId} from "react";
import {dayStatus} from "./day-status";

import {Button} from "@/components/ui/button";
import {Card,CardContent,CardDescription,CardHeader,CardTitle} from "@/components/ui/card";
import {GradientBadge} from "@/components/common/gradient-badge";
import {day,format,monday} from "../classes/schedule";
import {useClasses} from "../classes/hooks/use-classes";
import {best,days,iso,sets,status,targetsAt,volume,type Journal,type Phase,type Row} from "./model";
import {PhaseDayPopover} from "./phase-day-popover";
import {heading} from "./goal-charts";

function SessionDonut({name,score}:{name:string;score:number|null}){
  const id=useId();
  const percent=score==null?null:Math.round(score*100);
  return <span className="relative grid aspect-square w-full max-w-28 place-items-center self-center">
    <svg aria-hidden className="absolute inset-0 size-full" viewBox="0 0 100 100">
      <defs>
        <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop stopColor="#e8410b"/><stop offset="50%" stopColor="#ff8523"/><stop offset="100%" stopColor="#ffe391"/>
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" opacity=".12" strokeWidth="6"/>
      {percent!=null&&percent>0&&<circle cx="50" cy="50" r="45" fill="none" stroke={`url(#${id})`} strokeWidth="6"
        transform="rotate(-90 50 50)" pathLength="100" strokeDasharray={`${percent} 100`} strokeLinecap="round"/>}
    </svg>
    <span className="flex w-[72%] min-w-0 flex-col items-center text-center">
      <span className="line-clamp-2 w-full text-[11px] leading-tight wrap-anywhere @5xl:text-xs">{name}</span>
      {percent!=null&&<strong className="text-base leading-tight @5xl:text-lg">{percent}%</strong>}
    </span>
  </span>;
}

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
  const range=days(phase.start,phase.end);
  const maxBurned=range.reduce((max,d)=>d<=today?Math.max(max,j.logs[d]?.burned??0):max,0);
  const fill=(ratio:number)=>`rgb(249 115 22 / ${0.025+0.095*ratio})`;
  const first=monday(phase.start);
  const targets=targetsAt(phase,selected);
  const index=((selected-phase.start)/day)%7;
  const {planned,met,group}=trainingDay(j,phase,selected,today);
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
  const criteria=tr("Set đạt cả mức tạ và số lần yêu cầu","Sets meeting both load and rep targets","重量・回数の両方を達成したセット");
  const detail={
    title:<>{iso(selected)}{group&&" · "+group}</>,
    action:selected<=today&&<Button onClick={()=>openDay(selected)}>{tr("Mở nhật ký","Open journal","日誌を開く")} →</Button>,
    body:<>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <GradientBadge variant={state==="completed"?"success":state==="missed"?"danger":"default"}>{labels[state]}</GradientBadge>
        </div>
        {!!planned.length&&selected<=today&&<p className="mt-2">{criteria} · {met.length}/{planned.length}</p>}
        <CardDescription>{tr("Tăng tải","Load increase","増量")} +{targets?.increase??0} kg/{tr("tuần","week","週")}</CardDescription>
        <CardDescription>{tr("Thực tế / Kế hoạch","Actual / Planned","実績 / 計画")}</CardDescription>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {session.map(([title,value,target,unit])=><div key={title}><CardDescription>{title}</CardDescription>
          <strong>{value??"—"}</strong> / {target||"—"} {unit}</div>)}
      </div>
      {names.map(name=>{
        const rows=planned.filter(r=>r.name===name);
        const actual=done.filter(r=>r.name===name);
        const rests=[...new Set(rows.map(r=>r.rest).filter(n=>n!=null))];
        const pr=best(phaseSets,name);
        return <div key={name}>
          <section className="space-y-2">
            <div><h4 className={heading}>{name}{rows.length>0&&selected<=today&&" · "+met.filter(r=>r.name===name).length+"/"+rows.length+" sets"}</h4>
              <CardDescription>{tr("Nghỉ","Rest","休憩")} {rests.length?rests.join(" / ")+"s":"—"} · {tr("PR giai đoạn","Phase PR","フェーズ最高")} {pr?pr+" kg":"—"}</CardDescription>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><CardDescription>{tr("Kế hoạch","Planned","計画")}</CardDescription>{describe(rows)}</div>
              <div><CardDescription>{tr("Đã tập","Completed","実績")}</CardDescription><strong>{describe(actual)}</strong></div>
            </div>
          </section>
        </div>
      })}
      {!names.length&&<div><CardDescription>{tr("Không có bài tập theo lịch.","No exercises scheduled.","予定種目なし")}</CardDescription></div>}
    </>
  };
  return <Card>
    <CardHeader>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <CardTitle className={heading}>{tr("Lịch tập giai đoạn","Phase training calendar","フェーズの運動カレンダー")}</CardTitle>
          <Hint text={tr(
            "Tỷ lệ hoàn thành = số set đạt cả mức tạ và số lần yêu cầu / tổng set kế hoạch. Ngày chỉ tập cardio tính theo số phút thực hiện / mục tiêu.",
            "Completion is the share of planned sets meeting both load and rep targets. Cardio-only days use minutes logged versus planned.",
            "重量と回数の両方を満たしたセットの割合です。有酸素運動のみの日は目標時間に対する実績で計算します。"
          )}>
            <Button variant="ghost" size="icon" className="size-7 rounded-full text-muted-foreground" aria-label={tr("Cách tính tỷ lệ hoàn thành","How completion is calculated","達成率の計算方法")}><Info/></Button>
          </Hint>
        </div>
        {maxBurned>0&&<div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
        <span>{tr("Tiêu hao","Burned","消費")} · 0</span>
        <span className="flex gap-1" aria-hidden>
          {[0,.25,.5,.75,1].map(ratio=><span key={ratio} className="size-3 rounded-sm" style={{backgroundColor:fill(ratio)}}/>)}
        </span>
        <span>{maxBurned.toLocaleString(locale)} kcal</span>
        </div>}
      </div>
    </CardHeader>
    <CardContent className="@container">
      <div className="overflow-x-auto overscroll-x-contain pb-1">
      <div className="grid min-w-[49rem] grid-cols-7">
        {days(first,first+6*day).map(d=><div key={d} className="pb-2 text-center text-sm text-muted-foreground">
          {format(d,locale,{weekday:"short"})}
        </div>)}
        {range.map((d,i)=>{
          const state=status(j,d,today);
          const rest=state==="rest";
          const label=labels[state];
          const summary=trainingDay(j,phase,d,today);
          const name=summary.group||tr("Tập luyện","Training","運動");
          const burned=!rest&&d<=today?j.logs[d]?.burned:undefined;
          const calories=burned==null?null:(j.logs[d]?.estimatedBurn?"≈ ":"")+burned.toLocaleString(locale)+" kcal";
          const percent=summary.score==null?null:Math.round(summary.score*100)+"%";
          const title=[iso(d),label,!rest&&name,!rest&&percent,calories].filter(Boolean).join(" · ");
          const [StatusIcon,tone]=dayStatus[state];
          const dayLabel=tr("Ngày","Day","日")+" "+String(i+1).padStart(2,"0");
          return <PhaseDayPopover key={d} date={d} {...{selected,choose,detail}}>
            <Button variant="custom" className="group/day grid h-auto min-w-0 grid-cols-1 grid-rows-[1fr_auto_1fr] items-center justify-items-center gap-1 rounded-none bg-foreground/5 p-2 text-left tabular-nums hover:inset-ring hover:inset-ring-primary/50 focus-visible:inset-ring-2 focus-visible:inset-ring-ring aria-expanded:inset-ring-2 aria-expanded:inset-ring-primary"
              style={{gridColumnStart:i===0?1+(phase.start-first)/day:undefined,
                backgroundColor:burned!=null&&maxBurned>0?fill(burned/maxBurned):undefined}}
              aria-current={d===today?"date":undefined} aria-label={dayLabel+" · "+title} title={title}>
              <span className="w-full min-w-0 self-start">
                <span className="flex items-center justify-between gap-1 text-[10px] @5xl:text-xs">
                  <span className="shrink-0 text-muted-foreground">{dayLabel}</span>
                  <span className={`flex min-w-0 items-center gap-1 ${tone}`}>
                    <StatusIcon className="size-3.5" aria-hidden/>
                    <span className="hidden truncate text-[11px] @min-[62rem]:inline">{label}</span>
                  </span>
                </span>
                <strong className="text-base leading-tight group-aria-[current=date]/day:text-primary-text">{format(d,locale,{day:"2-digit",month:"2-digit"})}</strong>
              </span>
              {rest?<span className="text-xs text-muted-foreground @min-[62rem]:invisible">{label}</span>:
                <SessionDonut name={name} score={summary.score}/>}
              <span className="text-center text-xs text-muted-foreground">{calories}</span>
            </Button>
          </PhaseDayPopover>;
        })}
      </div>
      </div>
    </CardContent>
  </Card>;
}
