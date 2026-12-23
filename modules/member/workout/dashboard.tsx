"use client";
import { useConfirmation } from "@/components/ui/form-feedback";

import { useState } from "react";
import {Goals,EmptyArt} from "./goals";
import {MemberBreadcrumb} from "@/components/layout/member-breadcrumb";
import {demoJournal} from "./demo";
import {Field} from "./fields";
import type {Goal} from "./model";
import {PhaseTraining} from "./phase-training";
import {PhaseNutrition} from "./phase-nutrition";
import {PhaseHeader,PhaseOverview} from "./phase-overview";
import {useSearchParams} from "next/navigation";
import Link from "next/link";
import {useJournal} from "./use-journal";
import {Overall} from "./phase-panels";
import {PhaseHabits} from "./phase-habits";
import { ExercisePicker } from "./exercise-picker";
import {Planner} from "./planner";
import {JournalPanel,adherenceStats} from "./journal-panels";
import {daily} from "./tracking";
import {Photos} from "./photos";
import {PhaseBody} from "./phase-body";
import {PhaseReview} from "./phase-review";
import {SessionSets} from "./session-sets";
import {JournalSync} from "./journal-sync";
import {Button} from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-time-picker";
import {Input} from "@/components/ui/input";
import {Card} from "@/components/ui/card";
import {Progress} from "@/components/ui/progress";
import {Skeleton} from "@/components/ui/skeleton";
import {Tabs,TabsList,TabsTrigger} from "@/components/ui/tabs";
import {useClasses} from "../classes/hooks/use-classes";
import {day,midnight} from "../classes/schedule";
import {exercises} from "../explore/data/mockData";
import {days,iso,parse,phaseAt,plan,status,sets,best,volume,type Phase,type Journal,type Row,type Log} from "./model";

export function Today(){return <Dashboard home/>}
export default function Workout(){return <Dashboard/>}

function Dashboard({home=false}:{home?:boolean}){
  const {id,now,tr,data,error,failed,save}=useJournal(home);
  const demo=useSearchParams().get("demo")==="1"&&!home;
  if(error || !id) return <p>{tr("Cần tài khoản hội viên","Member account required","会員限定")}</p>;
  if(!data || !now) return <Skeleton className="h-[650px]"/>;
  if(demo)return <Preview key={id+midnight(now)} today={midnight(now)}/>;
  return <div className={home?"min-w-0":"space-y-4 pb-20 sm:pr-12"}>
    {failed && <p role="alert">{tr("Không lưu được, kiểm tra lại dữ liệu","Save failed, check data","保存失敗")}</p>}
    <Workspace key={id} j={data} today={midnight(now)} home={home} save={save}/>
    <JournalSync key={`sync:${id}`} {...{id,data,home}}/>
  </div>
}

const names=[...new Set(["Squat","Bench Press","Deadlift","Leg Press","Lunges","Hip Thrust",...exercises.map(e=>e.name)])];
const groups="flex flex-wrap items-center gap-2";
const grid="grid gap-3 sm:grid-cols-2 lg:grid-cols-3";
function Preview({today}:{today:number}){
  const [j,set]=useState(()=>demoJournal(today));
  const {tr,locale}=useClasses();
  return <div className="space-y-4 pb-20 sm:pr-12">
    <Link href={"/"+locale+"/workout?tab=overview"}>{tr("Dữ liệu mẫu · Thoát xem thử","Demo data · Exit preview","サンプル · 終了")} →</Link>
    <Workspace j={j} today={today} home={false} preview save={next=>{set(next);return true}}/>
  </div>
}

function Workspace({j,today,home,save,preview=false}:{preview?:boolean;j:Journal;today:number;home:boolean;save:(j:Journal,date?:number)=>boolean}){
  const ask = useConfirmation();
  const {tr,locale}=useClasses();
  const params=useSearchParams();
  const requested = params.get("tab");
  const tab=params.has("history")?"history":requested && ["history","nutrition","habits","plan","results","body","food","recovery"].includes(requested)?requested:"overview";
  const [filter,filterMoves]=useState("all");
  const [wizard,open]=useState<{source?:Phase;editing:boolean;prior?:Phase[];newGoal?:Goal}>();
  const [setup,configure]=useState<{editing:boolean;initial?:Goal;draft?:Phase;prior?:Phase[];fromPlan?:boolean}>();
  function change(next: string,selectedDate?:number) {
    const url = new URL(window.location.href);
    if(selectedDate!==undefined)url.searchParams.set("date",iso(selectedDate));
    url.searchParams.delete("history");
    url.searchParams.set("tab", next);
    window.history.pushState(null, "", url);
  }
  const input=parse(params.get("date")??"");
  const date=input>0&&input<=today?input:today;
  function pick(t:number){
    if(!Number.isFinite(t)||t>today)return;
    const url=new URL(location.href);
    url.searchParams.set("date",iso(t));
    window.history.replaceState(null,"",url);
  }
  const selected=Number(params.get("phase"));
  function select(start:number){
    const url=new URL(location.href);
    document.querySelector("main")?.scrollTo(0,0);
    url.searchParams.set("tab","overview");
    url.searchParams.delete("date");
    if(start)url.searchParams.set("phase",String(start));else url.searchParams.delete("phase");
    window.history.pushState(null,"",url);
  }

  const current=phaseAt(j,today);
  const phase=j.phases.find(p=>p.start===selected) ?? current ?? j.phases.at(-1);
  const d=home?today:date;
  const p=phaseAt(j,d);
  const targets=plan(p,d);
  const log:Log=j.logs[d] ?? {rows:targets,minutes:0,cardio:0,finished:false};
  const done=sets(log);
  const labels={
    completed:tr("Hoàn thành","Completed","完了"),partial:tr("Tập một phần","Partial","一部"),
    active:tr("Đang tập","In progress","進行中"),missed:tr("Không tập","Missed","未実施"),
    rest:tr("Ngày nghỉ","Rest","休み"),scheduled:tr("Có lịch","Scheduled","予定"),free:tr("Ngoài lịch","Unscheduled","予定外")
  };
  const weight=tr("Cân nặng","Weight","体重")+" kg",fat=tr("Mỡ","Fat","体脂肪")+" %",muscle=tr("Cơ","Muscle","筋肉")+" kg";
  const field=(name:string,label:string,value?:number,max?:number,required=false,min=0)=>
    <Field className="text-sm">{label}<Input type="number" name={name} min={min} max={max} step="any" required={required} defaultValue={value||""}/></Field>;
  function patch(values:Partial<Log>){
    return save({...j,logs:{...j.logs,[d]:{...log,finished:false,...values}}},d);
  }
  const r=daily(j,d);
  const prior=Object.keys(j.logs).map(Number).filter(t=>t<d).sort((a,b)=>b-a).flatMap(t=>sets(j.logs[t]).map(row=>({...row,date:t})));
  const recent=[...new Set(prior.map(x=>x.name))];
  const moves=filter==="saved"?j.saved??[]:filter==="recent"?recent:[...new Set([...(j.saved??[]),...recent,...names])];
  function add(rows:Row[],apply:(r:Row[])=>void){
    return <form className={groups} onSubmit={e=>{
      e.preventDefault();
      const f=new FormData(e.currentTarget);
      const name=String(f.get("exercise")).trim();
      if(name) apply([...rows,...Array.from({length:Number(f.get("sets"))},()=>({name,kg:Number(f.get("kg")),reps:Number(f.get("reps")),rest:Number(f.get("rest")),done:false}))]);
    }}>
      <Tabs value={filter} onValueChange={filterMoves}><TabsList className="h-auto flex-wrap">
        <TabsTrigger value="all">{tr("Tất cả","All","すべて")}</TabsTrigger>
        <TabsTrigger value="recent">{tr("Đã tập","Recent","履歴")} ({recent.length})</TabsTrigger>
        <TabsTrigger value="saved">{tr("Đã lưu","Saved","保存済み")} ({j.saved?.length??0})</TabsTrigger>
      </TabsList></Tabs>
      <Field className="min-w-32 flex-1 text-sm">{tr("Bài tập","Exercise","種目")}<ExercisePicker moves={moves} saved={j.saved} name="exercise" required/></Field>
      <Field className="w-16 text-sm">Sets<Input type="number" name="sets" defaultValue={3} min={1} max={50} required/></Field>
      <div className="w-20">{field("kg","kg")}</div>
      <Field className="w-16 text-sm">Reps<Input type="number" name="reps" defaultValue={10} min={1} required/></Field>
      {field("rest",tr("Nghỉ (giây)","Rest (sec)","休憩秒"),60)}
      <Button className="self-end" type="submit">+ {tr("Thêm","Add","追加")}</Button>
    </form>
  }
  const history=tr("Lịch sử","History","履歴");
  const journal=<Card key={d} className={"gap-4 p-5 "+(home?"h-[650px] overflow-y-auto":"")}>
    <div className="flex items-center justify-between">
      <strong>{home?tr("Bài tập hôm nay","Today's workout","今日の運動"):iso(d)}</strong>
      {home && <Link className="text-sm text-primary-text" href={"/"+locale+"/workout?tab=history"}>Workout →</Link>}
    </div>
    <p className="text-sm">{p && p.goal+" · "+(1+(d-p.start)/day)+"/"+(1+(p.end-p.start)/day)+" · "}{labels[status(j,d,today)]}</p>
    {r.targets && r.training && <p>{r.targets.duration[r.index]} min · Cardio {r.targets.aerobic[r.index]} min · {r.targets.burn[r.index]} kcal</p>}
    {!!log.rows.length&&<Progress value={100*done.length/log.rows.length}/>}
    {!!log.rows.length&&<p>{done.length}/{log.rows.length} sets · {volume(done).toLocaleString(locale)} kg</p>}
    {!home&&!log.rows.length&&!log.cardio&&<EmptyArt kind="phase" text={tr("Chưa có bài tập. Thêm bài bên dưới hoặc ghi số phút cardio.","No exercises yet. Add an exercise or log cardio below.","種目を追加するか、有酸素運動の時間を入力してください。")}/>}
    {log.minutes<log.cardio&&<p role="alert">{tr("Tổng thời gian phải bao gồm cả phút cardio.","Total time must include cardio minutes.","合計時間には有酸素運動を含めてください。")}</p>}
    {!!log.rows.length&&<SessionSets key={String(log.finished)} {...{log,targets,prior}} live={d===today} update={rows=>patch({rows})}/>}
    {!log.finished && add(log.rows,rows=>patch({rows}))}
    <div className={groups}>
      {(["minutes","cardio","burned"] as const).map(k=><Field className="w-32 text-sm" key={k}>{k==="minutes"?tr("Tổng phút","Total min","合計分"):k==="burned"?"kcal":"Cardio (min)"}<Input type="number" min={0} max={k==="burned"?undefined:1440} disabled={log.finished} value={log[k]||""} onChange={e=>{if(e.target.validity.valid)patch({[k]:Number(e.target.value)})}}/></Field>)}
    </div>
    <div className={groups}>
      {!log.finished && !!log.rows.length && <Button variant="outline" disabled={log.rows.some(r=>!r.reps)} onClick={()=>patch({rows:log.rows.map(r=>({...r,done:true}))})}>{tr("Chọn tất cả","Check all","全選択")}</Button>}
      {log.finished ? !home && <Button onClick={()=>patch({})}>{tr("Sửa","Edit","編集")}</Button> :
        <Button disabled={(!done.length&&!log.cardio)||log.minutes<log.cardio} onClick={()=>patch({finished:true})}>{tr("Hoàn thành","Finish","完了")}</Button>}
      {!home && j.logs[d] && <Button variant="destructive" onClick={async ()=>{
        if(await ask(tr("Xóa kết quả?","Delete log?","削除？"))){const logs={...j.logs};delete logs[d];save({...j,logs},d)}
      }}>{tr("Xóa","Delete","削除")}</Button>}
      {home && <Link href={"/"+locale+"/workout?history=1"}>{history} →</Link>}
    </div>
  </Card>;

  if(home) return journal;
  if(["history","nutrition","habits"].includes(tab))return <><MemberBreadcrumb journal/><JournalPanel {...{j,d,today,pick,save,tab,change,labels}} workout={journal}/></>;
  function backToGoals(){configure(undefined);open(undefined);select(0)}
  if(setup)return <><MemberBreadcrumb onBack={backToGoals} detail={setup.editing?tr("Sửa mục tiêu","Edit goal","目標編集"):tr("Thêm mục tiêu","New goal","目標追加")}/><Overall j={j} today={today} initial={setup.initial} fromPlan={setup.fromPlan} prior={setup.prior} editing={setup.editing} cancel={()=>configure(undefined)} submit={goal=>{
    if(setup.editing){if(save({...j,goal}))configure(undefined);return}
    configure(undefined);open({newGoal:goal,editing:false,source:setup.draft,prior:setup.prior});
  }}/></>;
  if(wizard)return <><MemberBreadcrumb onBack={backToGoals} detail={wizard.newGoal?.name??(wizard.editing?tr("Sửa kế hoạch","Edit plan","編集"):tr("Thêm giai đoạn","Add phase","追加"))}/><Planner moves={moves} {...wizard} {...{j,today,save,add}} cancel={()=>open(undefined)} back={draft=>{configure({initial:wizard.newGoal,fromPlan:true,editing:false,draft});open(undefined)}} finish={()=>{open(undefined);select(0)}}/></>;
  if(!phase||(!selected&&tab==="overview"))return <Goals {...{j,today,save,grid,groups}} view={select}
    create={async ()=>{if(!j.goal||await ask(tr("Khi kích hoạt mục tiêu mới, mục tiêu hiện tại sẽ chuyển vào lịch sử. Tiếp tục?","Activating a new goal archives the current one. Continue?","現在の目標を履歴に移しますか？")))configure({editing:false})}}
    edit={()=>configure({editing:true})} add={()=>open({editing:false})}
    resume={index=>{
      document.querySelector("main")?.scrollTo(0,0);
      if(index===undefined){
        if(j.goalDraft)configure({editing:false,initial:j.goalDraft,draft:j.draft,prior:j.pending});
        else open({source:j.draft,editing:false});
        return;
      }
      const previous=j.history?.[index]?.goal;
      if(!previous)return;
      const start=Math.max(today,(j.phases.at(-1)?.end??0)+day);
      const latest=Object.keys(j.body).map(Number).filter(d=>d<=today).sort((a,b)=>b-a)[0];
      configure({editing:false,initial:{...previous,start,end:start+previous.end-previous.start,
        baseline:{...previous.baseline,...j.body[latest]}}});
    }}/>;
  const archive=j.history?.find(h=>h.starts.includes(phase.start));
  const archived=!!archive;
  const parent=archive?.goal??j.goal;
  const past=days(phase.start,Math.min(phase.end,archive?.closed??today));
  const score=adherenceStats(j,past).adherence;
  const dates=Object.keys(j.body).map(Number).sort((a,b)=>b-a);
  const measurement=(t:number)=>j.body[dates.find(x=>x<=t)??-1];
  const last=j.body[dates.find(t=>past.includes(t))??-1];
  const initial=measurement(phase.start)??parent?.baseline??j.body[past.find(t=>j.body[t])??-1];
  const metrics=phase?[
    [weight,initial?.weight,last?.weight,phase.weight],
    [fat,initial?.fat,last?.fat,phase.fat],
    [muscle,initial?.muscle,last?.muscle,phase.muscle],
    [tr("Vòng eo","Waist","腹囲")+" cm",initial?.waist,last?.waist,phase.waist],
    [tr("Tuân thủ","Adherence","達成率")+" %",0,score==null?null:Math.round(score*100),phase.adherence],
    [phase.exercise+" PR kg",best(Object.keys(j.logs).map(Number).filter(t=>t<phase.start).flatMap(t=>sets(j.logs[t])),phase.exercise),best(Object.keys(j.logs).map(Number).filter(t=>t<=phase.end).flatMap(t=>sets(j.logs[t])),phase.exercise),phase.record],
    ["Cardio · 7d (min)",0,past.slice(-7).reduce((a,t)=>a+(j.logs[t]?.cardio||0),0),phase.cardio],
    [tr("Buổi · 7 ngày","Sessions · 7d","回 · 7日"),0,past.slice(-7).filter(t=>j.logs[t]?.finished).length,phase.frequency]
  ] as const:[];
  function openDay(d:number,destination:"history"|"nutrition"|"habits"="history"){
    const url=new URL(location.href);
    url.searchParams.set("tab",destination);
    url.searchParams.set("date",iso(d));
    window.history.pushState(null,"",url);
    document.querySelector("main")?.scrollTo(0,0);
  }
  function choosePhaseDay(d:number){
    const url=new URL(location.href);
    url.searchParams.set("date",iso(d));
    window.history.replaceState(null,"",url);
  }
  function indicators(body:boolean){
    return metrics.map(([name,start,value,target],i)=>{
      if((i<4)!==body||(!target&&!body)||(!target&&value==null&&start==null))return null;
      const progress=!target||value==null||start==null?null:start===target?Number(value===target)*100:Math.min(100,Math.max(0,100*(value-start)/(target-start)));
      return <div key={name} className="space-y-2"><strong>{name}</strong>
        <p>{start??"—"} → <b>{value??"—"}</b> / {target||"—"}</p>
        {progress!=null&&<Progress value={progress}/>}
      </div>;
    })
  }
  return <>
    <MemberBreadcrumb detail={phase.goal} onBack={backToGoals}/>
    <PhaseHeader {...{j,phase,today,select}}/>
    {phase&&<div key={phase.start} className="space-y-4">
      <Tabs value={tab==="results"?"overview":tab} onValueChange={value=>change(value)}><TabsList className="h-auto flex-wrap">
      {Object.entries({overview:tr("Tổng quan","Overview","概要"),plan:tr("Tập luyện","Training","運動"),food:tr("Dinh dưỡng","Nutrition","栄養"),recovery:tr("Thói quen & phục hồi","Habits & recovery","習慣・回復"),body:"InBody & Photos"}).map(([k,v])=><TabsTrigger key={k} value={k}>{v}</TabsTrigger>)}
      </TabsList></Tabs>
      {(tab==="overview"||tab==="results")&&(archive?.closed??today)>=phase.end&&<PhaseReview {...{j,phase,today,save,select}}
        body={()=>change("body")} create={source=>open({source,editing:false})}/>}
      {(tab==="overview"||tab==="results")&&<PhaseOverview {...{j,phase,today,labels}} metrics={indicators(true)}
        body={()=>change("body")} openDay={openDay}/>}
      {tab==="plan"&&<Card className="p-5"><div className={grid}>{indicators(false)}</div></Card>}
      {tab==="plan"&&<PhaseTraining {...{j,phase,labels,openDay}} today={archive?.closed??today} date={input>=phase.start&&input<=phase.end?input:today} choose={choosePhaseDay}/>}
      {tab==="food"&&<PhaseNutrition {...{j,phase}} today={archive?.closed??today} date={input>=phase.start&&input<=phase.end?input:archive?.closed??today} choose={choosePhaseDay} openDay={d=>openDay(d,"nutrition")}/>}
      {tab==="recovery"&&<PhaseHabits {...{j,phase}} today={archive?.closed??today} date={input>=phase.start&&input<=phase.end?input:archive?.closed??today} choose={choosePhaseDay} openDay={d=>openDay(d,"habits")}/>}
    {tab==="body" && <>
      <PhaseBody key={phase.start} body={j.body} dates={past.filter(d=>j.body[d])}/>
      {!archived&&past.length>0&&<Card className="p-5"><form className={grid} onSubmit={async e=>{
        e.preventDefault();
        const f=new FormData(e.currentTarget),t=parse(String(f.get("date")));
        if(!j.body[t]||await ask(tr("Thay kết quả?","Replace?","更新？"))) save({...j,body:{...j.body,[t]:{waist:Number(f.get("waist"))||undefined,weight:Number(f.get("weight")),fat:Number(f.get("fat")),muscle:Number(f.get("muscle"))}}},t);
      }}>
        <Field>{tr("Ngày đo","Measurement date","測定日")}<DatePicker name="date" min={iso(phase.start)} max={iso(past.at(-1)!)} defaultValue={iso(past.at(-1)!)} required/></Field>
        {field("weight",weight,undefined,undefined,true,0.1)}{field("fat",fat,undefined,100,true)}{field("muscle",muscle,undefined,undefined,true,0.1)}
        {field("waist",tr("Vòng eo","Waist","腹囲")+" cm")}
        <Button type="submit">{tr("Lưu","Save","保存")}</Button>
      </form></Card>}
      {!preview&&<Photos key={phase.start} phase={phase} today={archive?.closed??today} readOnly={archived}/>}
    </>}
      <div className="flex flex-wrap justify-end gap-2">
        {!archived&&phase.end>=today&&<Button variant="secondary" onClick={()=>open({source:phase,editing:true})}>{tr("Sửa kế hoạch","Edit plan","編集")}</Button>}
        {j.goal&&<Button variant="outline" onClick={()=>open({source:phase,editing:false})}>{tr("Sao chép","Copy","複製")}</Button>}
      </div>
    </div>}
  </>
}


