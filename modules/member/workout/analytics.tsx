import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from "@/components/ui/select";
import {EmptyArt} from "@/components/common/empty-art";
import { useId,useState } from "react";
import { CartesianGrid, AreaChart, Area, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {useClasses} from "../classes/hooks/use-classes";
import { best, days, iso, sets, volume, type Journal, type Phase } from "./model";

function series(journal: Journal, phase: Phase, today: number, exercise: string) {
  return days(phase.start, Math.min(today, phase.end)).map(date => {
    const log = journal.logs[date];
    const rows = sets(log);
    const matching = rows.filter(row => row.name === exercise);
    return {
      date: iso(date),
      volume: volume(rows),
      minutes: log?.minutes ?? 0,
      cardio: log?.cardio ?? 0,
      strength: matching.length ? best(matching, exercise) : null,
      reps: matching.length ? matching.reduce((sum, row) => sum + row.reps, 0) : null,
      weight: journal.body[date]?.weight ?? null,
      muscle: journal.body[date]?.muscle ?? null,
      fat: journal.body[date]?.fat ?? null,
    };
  });
}

export function usePhaseComparison(journal:Journal, phases:Phase[], today:number){
  const {tr}=useClasses();
  const id=useId().replaceAll(":","");
  const metrics = {
    volume: tr("Khối lượng tập","Volume","運動量") + " (kg)",
    minutes: tr("Thời gian","Duration","時間") + " (min)",
    cardio: "Cardio (min)",
    strength: tr("Tạ cao nhất","Max load","最大重量") + " (kg)",
    reps: tr("Tổng số lần","Total reps","合計回数"),
    weight: tr("Cân nặng","Weight","体重") + " (kg)",
    fat: tr("Mỡ cơ thể","Body fat","体脂肪") + " (%)",
    muscle: tr("Khối cơ","Muscle mass","筋肉量") + " (kg)",
  };
  const [metric, setMetric] = useState<keyof typeof metrics>("volume");
  const names = new Set<string>();
  for (const p of phases) {
    for (const date of days(p.start, Math.min(p.end,today))) {
      sets(journal.logs[date]).forEach(row => names.add(row.name));
    }
  }
  const [choice, choose] = useState("");
  const exercise = names.has(choice) ? choice : [...names][0] ?? "";
  const lines=phases.map((phase,i)=>({
    key:"phase"+i,
    label:phase.goal+" · "+iso(phase.start),
    color:["var(--primary)","#60a5fa","#34d399","#c084fc"][i]??`hsl(${i*137.5%360} 75% 60%)`,
    rows:series(journal,phase,today,exercise)
  }));
  const points=Array.from({length:Math.max(0,...lines.map(l=>l.rows.length))},(_,i)=>({
    day:i+1,...Object.fromEntries(lines.map(l=>[l.key,l.rows[i]?.[metric]]))
  }));
  const controls=<div className="grid min-w-0 gap-2">
        <Select value={metric} onValueChange={v=>{if(v)setMetric(v as keyof typeof metrics)}}>
          <SelectTrigger aria-label={tr("Chỉ số","Metric","指標")}><SelectValue>{metrics[metric]}</SelectValue></SelectTrigger>
          <SelectContent>
          {Object.entries(metrics).map(([k,v])=><SelectItem key={k} value={k}>{v}</SelectItem>)}
        </SelectContent></Select>
        {(metric==="strength" || metric==="reps") && names.size>0 &&
          <Select value={exercise} onValueChange={v=>{if(v)choose(v)}}>
            <SelectTrigger aria-label={tr("Bài tập","Exercise","種目")}><SelectValue>{exercise}</SelectValue></SelectTrigger>
            <SelectContent>
            {[...names].map(n=><SelectItem key={n} value={n}>{n}</SelectItem>)}
          </SelectContent></Select>}
  </div>;
  const chart=<section className="min-w-0 space-y-3">
    <p className="text-sm font-medium">{metrics[metric]}{(metric==="strength"||metric==="reps")&&exercise?" · "+exercise:""}</p>
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {lines.map(l=><span key={l.key}><span style={{color:l.color}}>●</span> {l.label}</span>)}
    </div>
    {
      !lines.some(l=>l.rows.some(r=>r[metric]!=null))?<EmptyArt text={tr("Chưa có số liệu","No measurements","データなし")}/>:
      <div className="h-72 text-xs">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{top:10,right:14}}>
            <defs>{lines.map(l=><linearGradient key={l.key} id={id+l.key} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor={l.color} stopOpacity={0.38}/><stop offset="1" stopColor={l.color} stopOpacity={0}/>
            </linearGradient>)}</defs>
            <CartesianGrid vertical={false} stroke="var(--border)"/>
            <XAxis dataKey="day" tickLine={false} minTickGap={18}/>
            <YAxis width={52} axisLine={false} tickLine={false}/>
            <Tooltip labelFormatter={day=>tr("Ngày ","Day ","日 ")+day} contentStyle={{background:"var(--card)",borderRadius:12}}/>
            {lines.map(l=><Area key={l.key} dataKey={l.key} name={l.label} type="monotone" connectNulls
              stroke={l.color} strokeWidth={2} dot={l.rows.filter(r=>r[metric]!=null).length===1}
              fill={"url(#"+id+l.key+")"} isAnimationActive={false}/>)}
          </AreaChart>
        </ResponsiveContainer>
      </div>}
  </section>;
  return {controls,chart};
}

export function ExerciseTrend({j,phase,today,exercises,metric}:{metric:"volume"|"reps"|"sets"|"best";j:Journal;phase:Phase;today:number;exercises:{name:string;color:string}[]}){
  const {tr}=useClasses();
  const gradientId=useId().replaceAll(":","");
  if(!exercises.length)return <EmptyArt text={tr("Chưa có bài tập trong kế hoạch.","No exercises planned for this phase.","予定種目がありません。")}/>;
  const series=exercises.map(({name,color},i)=>({
    name,color,key:"exercise"+i,
    total:null as number|null
  }));
  const points=days(phase.start,phase.end).map((d,i)=>{
    const logged=d<=today?sets(j.logs[d]).filter(row=>!row.skipped):[];
    const values:Record<string,number|null>={};
    for(const item of series){
      const rows=logged.filter(row=>row.name===item.name);
      if(rows.length){
        const prior=item.total??0;
        item.total=metric==="best"?Math.max(prior,best(rows,item.name)):prior+(
          metric==="volume"?volume(rows):metric==="sets"?rows.length:rows.reduce((n,row)=>n+row.reps,0)
        );
      }
      values[item.key]=rows.length?item.total:null;
    }
    return {day:i+1,date:iso(d),...values};
  });
  const unit=metric==="volume"||metric==="best"?" kg":"";
  return <section className="min-w-0">
    {series.some(item=>item.total!=null)?<div className="h-80 text-xs">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{top:12,right:24}}>
          <defs>
            {series.map(item=><linearGradient key={item.key} id={gradientId+item.key} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={item.color} stopOpacity={0.38}/>
              <stop offset="100%" stopColor={item.color} stopOpacity={0}/>
            </linearGradient>)}
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)"/>
          <XAxis dataKey="day" tickFormatter={v=>tr("Ngày ","Day ","日 ")+v} tickLine={false} minTickGap={14}/>
          <YAxis width={55} tickLine={false} axisLine={false}/>
          <Tooltip labelFormatter={v=>points[Number(v)-1]?.date} contentStyle={{background:"var(--card)",borderRadius:12}}/>
          {series.map(item=><Area key={item.key} type="monotone" connectNulls fill={`url(#${gradientId+item.key})`} fillOpacity={1} name={item.name} dataKey={item.key}
            unit={unit} stroke={item.color} strokeWidth={2.5} dot={{r:3,fill:item.color,stroke:"var(--card)",strokeWidth:1.5}} isAnimationActive={false}/>)}
        </AreaChart>
      </ResponsiveContainer>
    </div>:<EmptyArt text={tr("Chưa ghi nhận set nào.","No sets logged yet.","記録されたセットがありません。")}/>}
  </section>;
}
