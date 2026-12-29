"use client";

import {useEffect,useState} from "react";
import {ChevronDown} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Progress} from "@/components/ui/progress";
import {ExerciseImage} from "./exercise-image";
import {Card,CardDescription} from "@/components/ui/card";
import {useClasses} from "../classes/hooks/use-classes";
import {Field} from "./fields";
import {best,iso,type Log,type Row} from "./model";

type Timer={index:number;end:number;seconds:number};

function RestClock({timer,stop,extend}:{timer:Timer;stop:()=>void;extend:()=>void}){
  const {tr}=useClasses();
  const [now,tick]=useState(()=>Date.now());
  const left=Math.max(0,Math.ceil((timer.end-now)/1000));
  const running=left>0;
  useEffect(()=>{
    if(!running)return;
    const id=window.setInterval(()=>tick(Date.now()),250);
    return ()=>window.clearInterval(id);
  },[running]);
  return <div className="space-y-2">
    <div className="flex flex-wrap items-center gap-2">
      <strong role="status">{running?tr("Nghỉ","Rest","休憩"):tr("Hết giờ nghỉ","Rest complete","休憩終了")}</strong>
      <span role="timer">{Math.floor(left/60)}:{String(left%60).padStart(2,"0")}</span>
      {running&&<Button size="sm" variant="outline" onClick={extend}>+15s</Button>}
      <Button size="sm" variant="secondary" onClick={stop}>{running?tr("Bỏ qua","Skip","スキップ"):tr("Đóng","Close","閉じる")}</Button>
    </div>
    <Progress value={Math.min(100,100*left/timer.seconds)}/>
  </div>;
}

export function SessionSets({flat,log,targets,prior,live,update}:{
  flat:boolean;log:Log;targets:Row[];prior:(Row&{date:number})[];live:boolean;update:(rows:Row[])=>boolean
}){
  const {tr}=useClasses();
  const [timer,setTimer]=useState<Timer>();
  const [expanded,expand]=useState<string>();
  const groups=new Map<string,number[]>();
  log.rows.forEach(({name},index)=>{
    const indices=groups.get(name) ?? [];
    indices.push(index);
    groups.set(name,indices);
  });
  const sessions=new Map<string,Map<number,Row[]>>();
  for(const row of prior){
    const byDate=sessions.get(row.name)??new Map<number,Row[]>();
    const rows=byDate.get(row.date)??[];
    rows.push(row);
    byDate.set(row.date,rows);
    sessions.set(row.name,byDate);
  }
  return <div className="grid min-w-0 gap-3">{Array.from(groups,([name,indices])=>{
    const row=log.rows[indices[0]];
    const history=sessions.get(name);
    const completed=indices.filter(i=>log.rows[i].done && !log.rows[i].skipped).length;
    const percent=Math.round(100*completed/indices.length);
    const Group=flat?"section":Card;
    return <Group key={name} {...(flat?{}:{surface:"inset" as const,size:"sm" as const})} role="group" aria-label={name}
      className={flat?"flex min-w-0 flex-col gap-3":"min-w-0 gap-3 border border-border px-3 sm:px-4"}>
      <details className="group/exercise">
        <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
          <ExerciseImage name={name}/>
          <span className="grid min-w-0 flex-1 gap-1.5">
            <span className="flex flex-wrap items-center justify-between gap-x-2">
              <strong className="wrap-anywhere text-base">{name}</strong>
              <span className="font-semibold tabular-nums text-primary-text">{percent}%</span>
            </span>
            <span className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <span className="block h-full rounded-full bg-primary transition-all" style={{width:percent+"%"}}/>
            </span>
            <span className="text-xs tabular-nums text-muted-foreground">
              {completed}/{indices.length} sets {history && <> · PR {best(prior,name)} kg</>}
              {row.skipped && <> · {tr("Đã bỏ qua","Skipped","スキップ済み")}</>}
            </span>
          </span>
          <ChevronDown className="size-4 shrink-0 transition-transform group-open/exercise:rotate-180" aria-hidden/>
        </summary>
      <div className="mt-3 grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {!log.finished&&<Button size="sm" variant="outline" onClick={()=>{
          const skip=!row.skipped;
          if(update(log.rows.map(item=>item.name===name?{...item,skipped:skip}:item)))setTimer(undefined);
        }}>{row.skipped?tr("Tập tiếp","Resume","再開"):tr("Bỏ qua","Skip","スキップ")}</Button>}
        {history&&<Button size="sm" variant="ghost" aria-expanded={expanded===name} onClick={()=>expand(expanded===name?undefined:name)}>
            {tr("Lịch sử","History","履歴")} ({history.size})
          </Button>
        }
      </div>
      {expanded===name&&history&&Array.from(history,([date,rows])=><CardDescription key={date}>
        {iso(date)} · {rows.map(x=>x.kg+" kg × "+x.reps).join(" · ")}
      </CardDescription>)}
      {indices.map((index,position)=>{
        const row=log.rows[index];
        const done=row.done;
        const n=position+1;
        const previous=history?.values().next().value?.[n-1];
        const target=targets[index];
        function replace(values:Partial<Row>){
          if(!update(log.rows.map((x,i)=>i===index?{...x,...values}:x)))return;
          if(values.done&&live){
            const seconds=row.rest??0;
            setTimer(seconds>0?{index,end:Date.now()+seconds*1000,seconds}:undefined);
          }else if(timer?.index===index&&values.done===false)setTimer(undefined);
        }
        if(row.skipped)return null;
        return <div key={index} className="space-y-2 border-t border-border/60 pt-3">
          <div className="flex flex-wrap items-end gap-2 text-sm">
            <div className="min-w-24 flex-1">
              <strong>Set {n}</strong>
              {target?.name===name&&<CardDescription>{tr("Kế hoạch","Plan","予定")}: {target.kg} kg × {target.reps}</CardDescription>}
              {previous&&<CardDescription>{tr("Lần trước","Last time","前回")}: {previous.kg} kg × {previous.reps}</CardDescription>}
            </div>
            {(["kg","reps","rest"] as const).map(k=><Field key={k} className="min-w-0 w-16 text-xs">
              {k==="rest"?tr("Nghỉ (s)","Rest (s)","休憩秒"):k}
              <Input aria-label={name+" · Set "+n+" · "+k} type="number" min={0} step={k==="kg"?"any":1} value={row[k]||""} placeholder={k==="reps"?"":"0"} disabled={log.finished}
                onChange={e=>{
                  if(e.target.validity.valid)replace({[k]:Number(e.target.value),...(k==="rest"?{}:{done:false})});
                }}/>
            </Field>)}
            <Button size="sm" aria-label={name+" · Set "+n} disabled={!row.reps||log.finished} aria-pressed={done}
              variant={done?"default":"outline"} onClick={()=>replace({done:!done})}>✓</Button>
          </div>
          {live&&done&&timer?.index===index&&<RestClock timer={timer} stop={()=>setTimer(undefined)}
            extend={()=>setTimer({...timer,end:timer.end+15000,seconds:timer.seconds+15})}/>}
        </div>;
      })}
      </div>
      </details>
    </Group>;
  })}</div>;
}
