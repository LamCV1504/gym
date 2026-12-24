"use client";

import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Progress} from "@/components/ui/progress";
import {CardDescription} from "@/components/ui/card";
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

export function SessionSets({log,targets,prior,live,update}:{
  log:Log;targets:Row[];prior:(Row&{date:number})[];live:boolean;update:(rows:Row[])=>boolean
}){
  const {tr}=useClasses();
  const [timer,setTimer]=useState<Timer>();
  const [expanded,expand]=useState<string>();
  const counts=new Map<string,number>();
  const sessions=new Map<string,Map<number,Row[]>>();
  for(const row of prior){
    const byDate=sessions.get(row.name)??new Map<number,Row[]>();
    const rows=byDate.get(row.date)??[];
    rows.push(row);
    byDate.set(row.date,rows);
    sessions.set(row.name,byDate);
  }
  return <>{log.rows.map((row,index)=>{
    const {name,done}=row;
    const n=(counts.get(name)??0)+1;
    counts.set(name,n);
    const history=sessions.get(name);
    const previous=history?.values().next().value?.[n-1];
    const target=targets[index];
    function replace(values:Partial<Row>){
      if(!update(log.rows.map((x,i)=>i===index?{...x,...values}:x)))return;
      if(values.done&&live){
        const seconds=row.rest??0;
        setTimer(seconds>0?{index,end:Date.now()+seconds*1000,seconds}:undefined);
      }else if(timer?.index===index&&values.done===false)setTimer(undefined);
    }
    return <div key={index} className="space-y-2">
      {n===1&&<div className="flex flex-wrap items-center gap-2">
        <strong>{name}</strong>
        {!log.finished&&<Button size="sm" variant="outline" onClick={()=>{
          const skip=!row.skipped;
          if(update(log.rows.map(item=>item.name===name?{...item,skipped:skip}:item)))setTimer(undefined);
        }}>{row.skipped?tr("Tập tiếp","Resume","再開"):tr("Bỏ qua","Skip","スキップ")}</Button>}
        {history&&<>
          <CardDescription>PR {best(prior,name)} kg</CardDescription>
          <Button size="sm" variant="ghost" aria-expanded={expanded===name} onClick={()=>expand(expanded===name?undefined:name)}>
            {tr("Lịch sử","History","履歴")} ({history.size})
          </Button>
        </>}
      </div>}
      {n===1&&expanded===name&&history&&Array.from(history,([date,rows])=><CardDescription key={date}>
        {iso(date)} · {rows.map(x=>x.kg+" kg × "+x.reps).join(" · ")}
      </CardDescription>)}
      {!row.skipped&&<div className="flex flex-wrap items-center gap-2 border-b pb-2 text-sm">
        <div className="min-w-24 flex-1">
          {n===1?"":name+" · "}Set {n}
          {target?.name===name&&<CardDescription>{tr("Kế hoạch","Plan","予定")}: {target.kg} kg × {target.reps}</CardDescription>}
          {previous&&<CardDescription>{tr("Lần trước","Last time","前回")}: {previous.kg} kg × {previous.reps}</CardDescription>}
        </div>
        {(["kg","reps","rest"] as const).map(k=><Field key={k} className="w-16 text-xs">
          {k==="rest"?tr("Nghỉ (s)","Rest (s)","休憩秒"):k}
          <Input type="number" min={0} step={k==="kg"?"any":1} value={row[k]||""} placeholder={k==="reps"?"":"0"} disabled={log.finished}
            onChange={e=>{
              if(e.target.validity.valid)replace({[k]:Number(e.target.value),...(k==="rest"?{}:{done:false})});
            }}/>
        </Field>)}
        <Button size="sm" aria-label={name+" · Set "+n} disabled={!row.reps||log.finished} aria-pressed={done}
          variant={done?"default":"outline"} onClick={()=>replace({done:!done})}>✓</Button>
      </div>}
      {live&&done&&timer?.index===index&&<RestClock timer={timer} stop={()=>setTimer(undefined)}
        extend={()=>setTimer({...timer,end:timer.end+15000,seconds:timer.seconds+15})}/>}
    </div>;
  })}</>;
}
