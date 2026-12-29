"use client";
import {BicepsFlexed,Flame,Ruler,Scale,X} from "lucide-react";
import {Popover,PopoverContent,PopoverTitle,PopoverTrigger} from "@/components/ui/popover";
import {dayStatus} from "./day-status";
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from "@/components/ui/select";
import {useId,useState} from "react";
import {Button} from "@/components/ui/button";
import {Card,CardHeader,CardTitle,CardContent,CardDescription} from "@/components/ui/card";

import {GradientBadge} from "@/components/common/gradient-badge";
import {PhaseDayPopover} from "./phase-day-popover";
import {energy} from "./tracking";
import {day,format,monday} from "../classes/schedule";
import {useClasses} from "../classes/hooks/use-classes";
import {adherenceStats} from "./journal-panels";
import {activePhases,days,iso,plan,scheduled,sets,status,volume,type Body,type Journal,type Phase} from "./model";
import {GoalTimeline,heading} from "./goal-charts";
import {ExerciseImage} from "./exercise-image";
import {groupLabel} from "./training-day";
import {ExerciseTrend} from "./analytics";

type Context={j:Journal;phase:Phase;today:number};
const pct=(v:number|null)=>v==null?"—":Math.round(v*100)+"%";

export function PhaseHeader({j,phase,today,goalName,baseline,children}:Context&{baseline?:Body;children:React.ReactNode;goalName?:string}){
  const {tr,locale}=useClasses();
  const archive=j.history?.find(h=>h.starts.includes(phase.start));
  const list=archive?j.phases.filter(p=>archive.starts.includes(p.start)):activePhases(j);
  const index=list.indexOf(phase);
  const end=archive?.closed??today;
  const future=end<phase.start,ended=!!archive||phase.end<end;
  const range=days(phase.start,phase.end);
  const past=range.filter(d=>d<=end);
  const {completed,adherence,training,nutrition,recovery}=adherenceStats(j,past);
  const scores=[training,nutrition,recovery];
  const categories=[tr("Tập luyện","Training","運動"),tr("Ăn uống","Nutrition","栄養"),tr("Nghỉ ngơi","Recovery","回復")];
  const burned=past.flatMap(d=>j.logs[d]?.burned??[]);
  const measurements=past.filter(d=>j.body[d]);
  const prior=Object.keys(j.body).map(Number).filter(d=>d<=phase.start).sort((a,b)=>b-a)[0];
  const initial=j.body[prior]??baseline??j.body[measurements[0]];
  const metrics=[
    {key:"weight",name:tr("Cân nặng","Weight","体重"),unit:"kg",icon:Scale,color:"#f97316",end:"#fbbf24"},
    {key:"fat",name:tr("Mỡ cơ thể","Body fat","体脂肪"),unit:"%",icon:Flame,color:"#f43f5e",end:"#fb923c"},
    {key:"muscle",name:tr("Khối cơ","Muscle","筋肉量"),unit:"kg",icon:BicepsFlexed,color:"#8b5cf6",end:"#d8b4fe"},
    {key:"waist",name:tr("Vòng eo","Waist","腹囲"),unit:"cm",icon:Ruler,color:"#14b8a6",end:"#22d3ee"}
  ] as const;
  const kpis=[
    [tr("Buổi theo lịch","Scheduled sessions","予定回数"),completed+"/"+range.filter(d=>scheduled(phase,d)).length],
    [tr("Tuân thủ","Adherence","達成率"),pct(adherence)],
    [tr("Khối lượng","Volume","総負荷"),future?"—":past.reduce((n,d)=>n+volume(sets(j.logs[d])),0).toLocaleString(locale)+" kg"],
    [tr("Tiêu hao","Burned","消費"),burned.length?burned.reduce((a,b)=>a+b,0).toLocaleString(locale)+" kcal":"—"]
  ];
  return <Card variant="featured">
    <CardContent className="flex flex-wrap items-center justify-between gap-2">
      <div className="min-w-0 space-y-1 wrap-anywhere">
        <p className={heading}>{goalName&&goalName+" · "}{tr("Giai đoạn","Phase","フェーズ")} {index+1}/{list.length}</p>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{phase.goal}</h1>
          <GradientBadge variant={ended?"default":future?"default":"warning"}>{ended?tr("Đã kết thúc","Ended","終了"):future?tr("Sắp tới","Upcoming","予定"):tr("Đang tập","Active","進行中")}</GradientBadge>
          {children}
        </div>
      </div>
      <GoalTimeline goal={phase} until={ended?Math.min(end,phase.end):end} archived={ended}/>
    </CardContent>
    <CardContent className="@container">
      <div className="grid gap-4 @5xl:grid-cols-[minmax(12rem,1fr)_4fr]">
        <div className="flex items-center justify-center gap-3 @5xl:flex-col">
          <div className="flex w-24 shrink-0 @xs:w-32 @5xl:w-40 @7xl:w-44"><AdherenceRings values={scores} large/></div>
          <dl className="min-w-0 space-y-1 text-sm tabular-nums @5xl:w-40">
            {categories.map((label,i)=><div key={label} className="flex items-center justify-between gap-3 @xs:gap-5">
              <dt className="flex items-center gap-2"><RingKey index={i}/>{label}</dt>
              <dd className="font-semibold">{pct(scores[i])}</dd>
            </div>)}
          </dl>
        </div>
        <div className="grid grid-cols-2 gap-2 @3xl:grid-cols-4 @3xl:gap-3">
          {kpis.map(([label,value],i)=>{
            const {key,...metric}=metrics[i];
            const history=measurements.flatMap(d=>{
              const reading=j.body[d][key];
              return reading==null?[]:[{date:d,value:reading}];
            });
            return <div key={label} className="row-span-2 grid min-w-0 grid-rows-subgrid gap-y-2 @3xl:gap-y-3">
              <div className="flex flex-col items-center justify-center gap-1 rounded-xl bg-foreground/5 px-2 py-4 text-center">
                <CardDescription>{label}</CardDescription>
                <strong className="text-lg font-semibold tabular-nums @lg:text-xl @5xl:text-2xl">{value}</strong>
              </div>
              <BodyMetric {...metric} initial={initial?.[key]} target={phase[key]} history={history}/>
            </div>;
          })}
        </div>
      </div>
    </CardContent>
  </Card>
}

const ringColors=[["#e8410b","#ff8523","#ffe391"],["#007b88","#12c69c","#95ffdc"],["#6037d8","#ae65ff","#fac2ff"]];

function RingKey({index}:{index:number}){
  return <span className="size-2 rounded-full" style={{background:`linear-gradient(135deg, ${ringColors[index].join(", ")})`}}/>;
}

function AdherenceRings({values,large=false,score}:{values:(number|null)[];large?:boolean;score?:number|null}){
  const id=useId();
  return <svg aria-hidden="true" viewBox="0 0 100 100" className={`size-auto w-full self-center aspect-square ${large?"":"max-w-20"}`}>
    <defs>
      {ringColors.map(([start,mid,end],i)=><linearGradient key={i} id={id+i} x1="10%" y1="20%" x2="90%" y2="80%">
        <stop stopColor={start}/>
        <stop offset="50%" stopColor={mid}/>
        <stop offset="100%" stopColor={end}/>
      </linearGradient>)}
    </defs>
    {values.map((value,i)=>{
      const radius=44-i*10;
      const progress=Math.min(100,Math.max(0,(value??0)*100));
      return <g key={i} fill="none" strokeWidth="6" transform="rotate(-90 50 50)">
        <circle cx="50" cy="50" r={radius} stroke="currentColor" opacity={value==null?0.07:0.14}/>
        {progress>0&&<circle cx="50" cy="50" r={radius} pathLength="100" stroke={`url(#${id+i})`}
          strokeDasharray={`${progress} 100`} strokeLinecap={progress>=95?"butt":"round"}/>}
      </g>;
    })}
    {score!=null&&<text x="50" y="50" textAnchor="middle" dominantBaseline="central" fill="currentColor"
      fontSize={score>=.995?12:14} fontWeight="700" className="hidden @2xl:block">{pct(score)}</text>}
  </svg>;
}

export function PerformanceTrend({j,phase,today}:Context){
  const {tr}=useClasses();
  const [choice,choose]=useState("");
  const [preview,setPreview]=useState("");
  const [pinned,setPinned]=useState("");
  const metrics={
    volume:tr("Khối lượng tích lũy (kg)","Cumulative volume (kg)","累積負荷 (kg)"),
    reps:tr("Số lần tích lũy","Cumulative reps","累積回数"),
    sets:tr("Số set tích lũy","Cumulative sets","累積セット数"),
    best:tr("Kỷ lục tạ (kg)","Personal best (kg)","最高重量 (kg)")
  };
  const [metric,setMetric]=useState<keyof typeof metrics>("volume");
  const palette=["#f97316","#14b8a6","#a78bfa","#38bdf8","#eab308","#ec4899"];
  const records=new Map<string,{name:string;groups:Set<string>;color:string;max:number|null}>();
  const dates=days(phase.start,phase.end);
  dates.slice(0,7).forEach((date,index)=>{
    for(const row of plan(phase,date)){
      if(!row.name)continue;
      const split=phase.splits?.[index]??"auto";
      const inferred=/^deadlift$/i.test(row.name)?"Pull":/^(hip thrust|romanian deadlift)$/i.test(row.name)?"Legs":"";
      const group=(split==="auto"&&inferred)||groupLabel(split,[row],0)||tr("Khác","Other","その他");
      const record=records.get(row.name)??{
        name:row.name,groups:new Set<string>(),max:null,
        color:palette[records.size]??`hsl(${records.size*137.5%360} 70% 55%)`
      };
      record.groups.add(group);
      records.set(row.name,record);
    }
  });
  for(const date of dates){
    if(date>today)break;
    for(const row of sets(j.logs[date])){
      const record=records.get(row.name);
      if(record&&!row.skipped)record.max=Math.max(record.max??0,row.kg);
    }
  }
  const exercises=[...records.values()];
  const groups=[...new Set(exercises.flatMap(item=>[...item.groups]))];
  const selected=groups.includes(choice)?choice:"";
  const visible=exercises.filter(item=>!selected||item.groups.has(selected));
  const active=preview||pinned;
  const title=tr("Kỷ lục trong giai đoạn","Phase personal bests","フェーズ最高重量");
  const all=tr("Tất cả nhóm","All groups","全グループ");
  return <Card>
    <CardHeader>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle className={heading}>{tr("Tiến độ từng bài tập","Exercise progress","種目別の進捗")}</CardTitle>
        {groups.length>0&&<div className="ml-auto grid w-full max-w-[29rem] grid-cols-2 gap-2">
          <Select value={selected} onValueChange={v=>{choose(v??"");setPreview("");setPinned("")}}>
            <SelectTrigger aria-label={tr("Nhóm tập","Training group","グループ")}><SelectValue>{selected||all}</SelectValue></SelectTrigger>
            <SelectContent><SelectItem value="">{all}</SelectItem>{groups.map(group=><SelectItem key={group} value={group}>{group}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={metric} onValueChange={v=>{if(v)setMetric(v as keyof typeof metrics)}}>
            <SelectTrigger aria-label={tr("Chỉ số","Metric","指標")}><SelectValue>{metrics[metric]}</SelectValue></SelectTrigger>
            <SelectContent>{Object.entries(metrics).map(([key,label])=><SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent>
          </Select>
        </div>}
      </div>
    </CardHeader>
    <CardContent className="@container">
      <div className="grid min-w-0 gap-5 @4xl:grid-cols-[minmax(16rem,1fr)_minmax(0,3fr)]">
        {visible.length>0&&<section className="flex min-w-0 flex-col gap-3 border-b pb-4 @4xl:border-r @4xl:border-b-0 @4xl:pr-4 @4xl:pb-0">
          <h3 className={heading}>{title}</h3>
          <div role="region" aria-label={title} tabIndex={0} className="branch-class-list max-h-60 space-y-4 overflow-y-auto overscroll-contain pr-1 @4xl:h-0 @4xl:max-h-none @4xl:flex-auto">
            {(selected?[selected]:groups).map(group=><section key={group} className="space-y-1.5">
              <h4 className="text-xs font-semibold text-muted-foreground">{group}</h4>
              {visible.filter(item=>item.groups.has(group)).map(({name,color,max})=>
                <button key={name} type="button" aria-pressed={pinned===name}
                  style={{borderLeftColor:color}}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-none border-0 border-l-4 p-2 text-left transition-colors hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring aria-pressed:bg-foreground/10"
                  onPointerEnter={e=>{if(e.pointerType==="mouse")setPreview(name)}}
                  onPointerLeave={()=>setPreview("")}
                  onFocus={e=>{if(e.currentTarget.matches(":focus-visible"))setPreview(name)}}
                  onBlur={()=>setPreview("")}
                  onClick={()=>setPinned(pinned===name?"":name)}>
                  <span className="shrink-0 [&>*]:size-10 [&>*]:rounded-none"><ExerciseImage name={name}/></span>
                  <span className="min-w-0 flex-1 wrap-anywhere">{name}</span>
                  <strong className="shrink-0 tabular-nums">{max==null?"—":max.toLocaleString()+" kg"}</strong>
                </button>)}
            </section>)}
          </div>
        </section>}
        <div className="min-w-0 min-h-80 only:col-span-full">
          <ExerciseTrend {...{j,phase,today,metric}} exercises={active?visible.filter(item=>item.name===active):visible}/>
        </div>
      </div>
    </CardContent>
  </Card>;
}

function BodyMetric({name,unit,icon:Icon,color,end,initial,target,history}:{
  name:string;unit:string;icon:typeof Scale;color:string;end:string;
  initial?:number;target?:number;history:{date:number;value:number}[]
}){
  const {tr,locale}=useClasses();
  const [open,setOpen]=useState(false);
  const last=history.at(-1);
  const value=last?.value;
  const number=new Intl.NumberFormat(locale,{maximumFractionDigits:1});
  const fmt=(v?:number)=>v==null?"—":number.format(v);
  const delta=value!=null&&initial!=null?Math.round((value-initial)*10)/10:null;
  const progress=!target||value==null||initial==null?null:initial===target?Number(value===target):
    Math.max(0,Math.min(1,(value-initial)/(target-initial)));
  const distance=!target||initial==null||value==null?0:Math.abs(target-value)-Math.abs(target-initial);
  const latest=last?tr("Lần đo cuối","Last measurement","最終測定")+" · "+iso(last.date):tr("Chưa có số đo","No measurements","測定なし");
  const values=history.map(h=>h.value);
  const min=Math.min(...values),max=Math.max(...values);
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger title={latest} className="flex min-w-0 cursor-pointer flex-col justify-center gap-3 rounded-xl border-0 bg-foreground/5 px-2 py-4 text-left tabular-nums transition-colors hover:bg-foreground/10 @lg:px-3 @7xl:px-5">
      <span className="flex w-full flex-wrap items-center justify-between gap-1 text-xs">
        <span className="flex items-center gap-1.5"><Icon size={16} color={color}/>{name}</span>
        {progress!=null&&<strong>{pct(progress)}</strong>}
      </span>
      <span className="flex w-full flex-wrap items-center justify-between gap-1">
        <span><strong className="text-xl @5xl:text-2xl">{fmt(value)}</strong> <small>{unit}</small></span>
        {delta!=null&&<span className={`text-xs ${distance<0?"text-emerald-700 dark:text-emerald-400":distance>0?"text-destructive":"text-muted-foreground"}`}>
          {delta>0?"↑ ":delta<0?"↓ ":""}{fmt(Math.abs(delta))} {unit==="%"?"pp":unit}
        </span>}
      </span>
      <span className="h-1 w-full">
        {progress!=null&&<span className="block h-full overflow-hidden rounded-full bg-foreground/10">
          <span className="block h-full rounded-full" style={{width:pct(progress),background:`linear-gradient(90deg,${color},${end})`}}/>
        </span>}
      </span>
      <span className="flex w-full flex-wrap justify-between gap-1 text-xs text-muted-foreground">
        <span>{tr("Ban đầu","Start","開始")} {fmt(initial)}</span>
        <span>{tr("Mục tiêu","Target","目標")} {fmt(target)}</span>
      </span>
    </PopoverTrigger>
    <PopoverContent className="w-72 max-w-[90vw] p-4">
      <div className="flex items-center justify-between">
        <PopoverTitle>{name} ({unit})</PopoverTitle>
        <Button size="icon" variant="ghost" aria-label={tr("Đóng","Close","閉じる")} onClick={()=>setOpen(false)}><X/></Button>
      </div>
      <CardDescription>{latest}</CardDescription>
      {history.length>1&&<svg viewBox="0 0 260 84" aria-hidden>
        <polyline fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" points={history.map(h=>
          [4+252*(h.date-history[0].date)/(history[history.length-1].date-history[0].date),max===min?42:80-76*(h.value-min)/(max-min)].join(",")).join(" ")}/>
      </svg>}
      <div className="max-h-44 overflow-y-auto overscroll-contain">
        {history.map(h=><div className="flex justify-between py-1" key={h.date}>{iso(h.date)}<strong>{fmt(h.value)} {unit}</strong></div>)}
      </div>
    </PopoverContent>
  </Popover>;
}

export function PhaseOverview({j,phase,today,labels,openDay}:Context&{
  labels:Record<string,string>;openDay:(d:number,destination:"history"|"nutrition"|"habits")=>void
}){
  const {tr,locale}=useClasses();
  const until=j.history?.find(h=>h.starts.includes(phase.start))?.closed??today;
  const range=days(phase.start,phase.end);
  const first=monday(phase.start);
  const destinations=["history","nutrition","habits"] as const;
  const rows=[tr("Tập luyện","Training","運動"),tr("Ăn uống","Nutrition","栄養"),tr("Nghỉ ngơi","Recovery","回復")];
  return <>
    <Card>
      <CardHeader>
        <CardTitle className={heading}>{tr("Tiến độ từng ngày","Daily progress","日別の進捗")}</CardTitle>
      </CardHeader>
      <CardContent className="@container">
        <div className="grid grid-cols-7 gap-1 @3xl:gap-2">
        {days(first,first+6*day).map(d=><div key={d} className="text-center text-[10px] text-muted-foreground @lg:text-sm">
          {format(d,locale,{weekday:"short"})}
        </div>)}
        {range.map((d,index)=>{
          const future=d>until;
          const state=status(j,d,until);
          const [StatusIcon,tone]=dayStatus[state];
          const scores=adherenceStats(j,[d]);
          const record=scores.records[0];
          const values=future?[null,null,null]:[scores.training,scores.nutrition,scores.recovery];
          const dateText=format(d,locale,{weekday:"short",day:"2-digit",month:"2-digit"});
          const dayLabel=tr("Ngày","Day","日")+" "+String(index+1).padStart(2,"0");
          const habits=record.habits;
          const descriptions=[
            [labels[state],!future&&j.logs[d]&&volume(sets(j.logs[d])).toLocaleString(locale)+" kg"].filter(Boolean).join(" · "),
            (future||!record.meals.length?"—":energy(record.macros).toLocaleString(locale))+" / "+(record.nutrition?energy(record.nutrition).toLocaleString(locale):"—")+" kcal",
            habits.length?(future?"—":habits.filter(h=>h.value!=null&&h.value>=h.target).length)+" / "+habits.length+" "+tr("đạt mục tiêu","targets met","目標達成"):tr("Không có lịch","Not scheduled","予定なし")
          ];
          const detail={
            title:<>{dayLabel} · {dateText}</>,
            body:<>{rows.map((name,i)=><div key={name} className="space-y-1">
              <div className="flex justify-between gap-2 font-semibold">{name}<span>{pct(values[i])}</span></div>
              <CardDescription>{descriptions[i]}</CardDescription>
            </div>)}</>,
            action:!future&&<div className="flex flex-wrap justify-end gap-2">
              {rows.map((name,i)=><Button key={name} size="sm" variant="outline" onClick={()=>openDay(d,destinations[i])}>{name} →</Button>)}
            </div>
          };
          return <PhaseDayPopover key={d} date={d} detail={detail}>
            <Button variant="outline" style={index===0?{gridColumnStart:1+Math.round((phase.start-first)/day)}:undefined} aria-current={d===today?"date":undefined}
              aria-label={[dayLabel,iso(d),labels[state],...rows.map((name,i)=>name+" "+pct(values[i]))].join(" · ")}
              data-future={future} className="data-[future=true]:opacity-65 h-auto min-w-0 flex-col items-stretch gap-1.5 rounded-lg whitespace-normal px-0.5 py-2 text-left tabular-nums @3xl:px-2 @min-[70rem]:px-3 aria-[current=date]:border-primary aria-[current=date]:bg-linear-to-br aria-[current=date]:from-primary/20 aria-[current=date]:to-primary/5 aria-expanded:ring-2 aria-expanded:ring-primary">
              <span className="flex items-center justify-between gap-1 text-[10px] leading-4 @5xl:text-xs">
                <span className="hidden whitespace-nowrap text-muted-foreground @lg:inline">{dayLabel}</span>
                <span className="text-[9px] text-muted-foreground @lg:hidden">{String(index+1).padStart(2,"0")}</span>
                <span title={labels[state]} className={`flex min-w-0 items-center gap-1 rounded-full @min-[62rem]:bg-current/10 @min-[62rem]:px-1.5 @min-[62rem]:py-0.5 ${tone}`}>
                  <StatusIcon aria-hidden className="size-2.5 @lg:size-3.5"/>
                  <span className="hidden truncate text-[11px] @min-[62rem]:block">{labels[state]}</span>
                </span>
              </span>
              <strong className="text-center text-[9px] leading-tight @xs:text-[10px] @md:text-sm @lg:text-left @3xl:text-base">
                {format(d,locale,{day:"2-digit",month:"2-digit"})}
              </strong>
              <AdherenceRings values={values} score={future?null:scores.adherence}/>
            </Button>
          </PhaseDayPopover>
        })}
        </div>
      </CardContent>
    </Card>
  </>;
}
