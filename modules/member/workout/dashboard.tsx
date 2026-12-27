"use client";
import {useCoaching,type Coaching} from "./use-coaching";
import {withCoaching,personalOnly,overlaps} from "./coaching";
import {ShareJournal} from "./coaching-panel";
import {trainingProgress} from "./tracking";
import {linkDay,plannedPhase} from "./model";
import { useConfirmation } from "@/components/ui/form-feedback";

import { useState } from "react";
import {EmptyArt} from "@/components/common/empty-art";
import {Goals} from "./goals";
import {MemberBreadcrumb, scrollContentToTop} from "@/components/layout/member-breadcrumb";
import {demoJournal} from "./demo";
import {Field} from "./fields";
import type {Setup} from "./planner";
import {PhaseTraining} from "./phase-training";
import {PhaseNutrition} from "./phase-nutrition";
import {PhaseHeader,PhaseOverview} from "./phase-overview";
import {useSearchParams} from "next/navigation";
import Link from "next/link";
import {useJournal} from "./use-journal";

import {PhaseHabits} from "./phase-habits";
import { estimate, recordedCalories } from "./planning";
import {splitLabels} from "./workout-splits";
import { ExerciseForm } from "./exercise-form";
import {useProfileStore} from "../profile/hooks/useProfile";
import {Planner} from "./planner";
import {JournalPanel,adherenceStats} from "./journal-panels";
import {daily} from "./tracking";
import {Photos} from "./photos";
import {PhaseBody} from "./phase-body";
import {PhaseReview} from "./phase-review";
import {WorkoutEntryDialog} from "./workout-entry-dialog";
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
import {days,iso,parse,phaseAt,plan,status,sets,best,volume,type Journal,type Row,type Log} from "./model";

export function Today(){return <Dashboard home/>}
export default function Workout(){return <Dashboard/>}

function Dashboard({home=false}:{home?:boolean}){
  const {id,now,tr,data,error,failed,save}=useJournal(home);
  const api=useCoaching();
  const demo=useSearchParams().get("demo")==="1"&&!home;
  if(error || !id) return <p>{tr("Cần tài khoản hội viên","Member account required","会員限定")}</p>;
  if(!data || !now) return <Skeleton className="h-[650px]"/>;
  if(demo)return <Preview key={id+midnight(now)} today={midnight(now)}/>;
  if(api.loading)return <Skeleton className="h-48"/>;
  const plans=api.data?.plans??[];
  const today=midnight(now);
  const journal=withCoaching(data,plans,today);
  function persist(next:Journal,d?:number){
    if(!data)return false;
    if(next.goal?.source==="SELF"&&next.goal!==journal.goal&&plans.some(r=>r.approved&&!r.closed&&overlaps(r.approved.goal,next.goal!)&&r.approved.goal.start<=today))return false;
    if(d!==undefined&&!journal.links?.[d]&&!next.links?.[d])next=linkDay(next,d,phaseAt(journal,d)??null);
    const archivePause=journal.paused&&!next.paused&&journal.goal===next.goal;
    const raw=personalOnly(next,data,plans);
    if(archivePause&&!data.paused){
      raw.goal=undefined;
      raw.history=next.history?.filter(h=>h.goal.source!=="TRAINER");
    }
    if(raw.goal?.source==="TRAINER")return false;
    return save(raw,d);
  }
  return <div className={home?"min-w-0":"space-y-4 pb-20"}>
    {failed && <p role="alert">{tr("Không lưu được, kiểm tra lại dữ liệu","Save failed, check data","保存失敗")}</p>}
    {api.error&&<p role="alert">{api.error}</p>}
    {plans.filter(r=>r.approved&&!r.closed&&api.data?.assignments.some(a=>a.id===r.assignment&&a.expires>now)).map(r=>
      <ShareJournal key={r.id} record={r} j={journal} today={today}/>)}
    <Workspace key={id} j={journal} today={today} home={home} save={persist} api={api}/>
    {id !== "faliz:workout:v1:showcase" && <JournalSync key={`sync:${id}`} {...{id,data,home}}/>}
  </div>
}

const names=[...new Set(["Squat","Bench Press","Deadlift","Leg Press","Lunges","Hip Thrust",...exercises.map(e=>e.name)])];
const groups="flex flex-wrap items-center gap-2";
const grid="grid gap-3 sm:grid-cols-2 lg:grid-cols-3";
function Preview({today}:{today:number}){
  const [j,set]=useState(()=>demoJournal(today));
  const {tr,locale}=useClasses();
  return <div className="space-y-4 pb-20">
    <Link href={"/"+locale+"/workout?tab=overview"}>{tr("Dữ liệu mẫu · Thoát xem thử","Demo data · Exit preview","サンプル · 終了")} →</Link>
    <Workspace j={j} today={today} home={false} preview save={next=>{set(next);return true}}/>
  </div>
}

function Workspace({j,today,home,save,api,preview=false}:{api?:Coaching;preview?:boolean;j:Journal;today:number;home:boolean;save:(j:Journal,date?:number)=>boolean}){
  const ask = useConfirmation();
  const {tr,locale}=useClasses();
  const params=useSearchParams();
  const requested = params.get("tab");
  const tab=params.has("history")?"history":requested && ["history","nutrition","habits","plan","results","body","food","recovery"].includes(requested)?requested:"overview";
  const profileWeight=useProfileStore(state=>state.profile?.weight);
  const [setup,configure]=useState<Setup>();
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
    scrollContentToTop();
    url.searchParams.set("tab","overview");
    url.searchParams.delete("date");
    if(start)url.searchParams.set("phase",String(start));else url.searchParams.delete("phase");
    window.history.pushState(null,"",url);
  }

  const current=phaseAt(j,today);
  const phase=j.phases.find(p=>p.start===selected) ?? current ?? j.phases.at(-1);
  const d=home?today:date;
  const p=phaseAt(j,d);
  const available=plannedPhase(j,d);
  const goalForDay=j.history?.find(h=>p&&h.starts.includes(p.start))?.goal??j.goal;
  const scoreToday=trainingProgress(j,d);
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
    const next={...log,finished:false,...values};
    const record=values.rows||values.finished?recordedCalories(next,bodyWeight):next;
    return save({...j,logs:{...j.logs,[d]:record}},d);
  }
  const r=daily(j,d);
  const prior=Object.keys(j.logs).map(Number).filter(t=>t<d).sort((a,b)=>b-a).flatMap(t=>sets(j.logs[t]).map(row=>({...row,date:t})));
  const recent=[...new Set(prior.map(x=>x.name))];
  const options={all:[...new Set([...(j.saved??[]),...recent,...names])],recent,saved:j.saved??[]};
  const lastWeight=Object.keys(j.body).map(Number).filter(t=>t<=d&&j.body[t].weight).sort((a,b)=>b-a)[0];
  const bodyWeight=j.body[lastWeight]?.weight||j.goal?.baseline.weight||profileWeight||0;
  function add(rows:Row[],apply:(r:Row[])=>void){
    return <ExerciseForm split={r.split} {...{options,rows}} apply={next=>apply(next.map((row,i)=>i<rows.length?row:{...row,plannedExerciseId:null}))} weight={bodyWeight}/>;
  }
  const history=tr("Lịch sử","History","履歴");
  const empty=!log.rows.length&&!log.cardio&&!log.minutes&&!log.finished;
  const entry=!log.finished&&<WorkoutEntryDialog {...{tr,log,patch,add}}/>;
  const journal=<Card surface={home?"glass":"dense"} key={d} className={"gap-4 p-5 "+(home?"h-[650px] overflow-y-auto":"")}>
    <div className="flex items-center justify-between">
      <strong>{home?tr("Bài tập hôm nay","Today's workout","今日の運動"):iso(d)}{r.split!=="auto"&&<span className="ml-2 text-primary-text">· {splitLabels[r.split]}</span>}</strong>
      {home && <Link className="text-sm text-primary-text" href={"/"+locale+"/workout?tab=history"}>Workout →</Link>}
    </div>
    {empty?<div className="flex flex-1 flex-col items-center justify-center gap-2 py-6">
      <EmptyArt text={!p&&home?tr("Chưa thiết lập lịch tập cho hôm nay.","No workout scheduled for today.","今日のトレーニング予定はありません。"):
        !p?tr("Chưa thiết lập lịch tập cho ngày này.","No workout scheduled for this day.","この日のトレーニング予定はありません。"):
        r.targets?.aerobic[r.index]?tr("Mục tiêu cardio","Cardio target","有酸素運動の目標")+" · "+r.targets.aerobic[r.index]+" min":
        r.training?tr("Chưa có bài tập cho buổi này.","No exercises for this session yet.","このセッションにはまだ種目がありません。"):
        tr("Ngày nghỉ. Bạn vẫn có thể ghi thêm bài tập.","Rest day. You can still log a workout.","休息日です。トレーニングも記録できます。")}/>
      {entry}
    </div>:<>
    <p className="text-sm">{p && p.goal+" · "+(1+(d-p.start)/day)+"/"+(1+(p.end-p.start)/day)+" · "}{labels[status(j,d,today)]}</p>
    {r.targets && r.training && <p>{tr("Kế hoạch","Plan","予定")} · {r.targets.duration[r.index]} min · Cardio {r.targets.aerobic[r.index]} min · {r.targets.autoBurn?.[r.index]?"≈ ":""}{r.targets.burn[r.index]} kcal</p>}
    {!!scoreToday.planned&&<><p>{scoreToday.performed}/{scoreToday.planned} {tr("bài theo kế hoạch","planned exercises","予定種目")}</p>
      <Progress value={100*scoreToday.performed/scoreToday.planned}/></>}
    {!!log.rows.length&&<p>{done.length}/{log.rows.length} sets · {volume(done).toLocaleString(locale)} kg</p>}
    {!log.finished&&!!log.rows.length&&!!bodyWeight&&<p className="text-sm text-muted-foreground">
      {tr("Dự kiến cho toàn bộ các set","Estimated for all sets","全セットの推定")} · ≈ {estimate(log.rows,bodyWeight).kcal} kcal
    </p>}
    {!!(log.minutes||log.cardio||log.burned)&&<p className="text-sm text-muted-foreground">{tr("Đã ghi","Logged","記録")} · {log.minutes} min · Cardio {log.cardio} min · {log.estimatedBurn?"≈ ":""}{log.burned??0} kcal</p>}
    {log.minutes<log.cardio&&<p role="alert">{tr("Tổng thời gian phải bao gồm cả phút cardio.","Total time must include cardio minutes.","合計時間には有酸素運動を含めてください。")}</p>}
    {!!log.rows.length&&<SessionSets key={String(log.finished)} {...{log,targets,prior}} live={d===today} update={rows=>patch({rows})}/>}
    </>}
    <div className={groups}>
      {!empty&&entry}
      {!log.finished && !!log.rows.length && <Button variant="outline" disabled={log.rows.some(r=>!r.reps)} onClick={()=>patch({rows:log.rows.map(r=>r.skipped?r:({...r,done:true}))})}>{tr("Chọn tất cả","Check all","全選択")}</Button>}
      {!empty&&(log.finished ? !home && <Button onClick={()=>patch({})}>{tr("Sửa","Edit","編集")}</Button> :
        <Button disabled={(!done.length&&!log.cardio)||log.minutes<log.cardio} onClick={()=>patch({finished:true})}>{tr("Kết thúc buổi tập","Finish session","終了")}</Button>)}
      {!home && j.logs[d] && <Button variant="destructive" onClick={async ()=>{
        if(await ask(tr("Xóa kết quả?","Delete log?","削除？"))){const logs={...j.logs};delete logs[d];save({...j,logs},d)}
      }}>{tr("Xóa","Delete","削除")}</Button>}
      {home && <Link href={"/"+locale+"/workout?history=1"}>{history} →</Link>}
    </div>
  </Card>;

  if(home) return <>
    {api?.data?.plans.some(r=>r.proposal&&r.decision==="pending")&&<Link className="block mb-2 text-sm font-medium text-primary" href={"/"+locale+"/workout?tab=overview"}>{tr("Bạn có kế hoạch từ PT cần xác nhận","Review your trainer’s plan","トレーナーの計画を確認")} →</Link>}
    {journal}
  </>;
  if(["history","nutrition","habits"].includes(tab))return <><MemberBreadcrumb journal/>
    {p&&goalForDay?<Card className="p-4"><strong>{goalForDay.name} · {goalForDay.trainerName??tr("Cá nhân","Personal","個人")}</strong>
      <div className={groups}>{p.goal}<Button variant="outline" onClick={()=>select(p.start)}>{tr("Xem Phase","View phase","詳細")}</Button></div></Card>:
      <Card className="p-4"><span>{tr("Nhật ký ngoài kế hoạch","Unscheduled journal","予定外")}</span>
      {available&&<Button variant="outline" className="self-end" onClick={async()=>{
        if(await ask(tr("Liên kết ngày này với","Link this day to","関連付け")+" "+available.goal+"?"))save(linkDay(j,d,available),d)
      }}>{tr("Liên kết kế hoạch","Link plan","予定と連携")}</Button>}</Card>}
    <JournalPanel {...{j,d,today,pick,save,tab,change,labels}} workout={journal}/></>;
  function backToGoals(){configure(undefined);select(0)}
  if(setup&&(!setup.editing||j.goal?.source!=="TRAINER"))return <>
    <MemberBreadcrumb onBack={backToGoals} detail={setup.editing?tr("Sửa kế hoạch","Edit plan","編集"):tr("Thêm mục tiêu","New goal","目標追加")}/>
    <Planner {...{setup,j,today,save,options}} cancel={backToGoals} finish={backToGoals}/>
  </>;
  if(!phase||(!selected&&tab==="overview"))return <Goals
    coaching={api} {...{j,today,save,grid,groups}} view={select}
    create={()=>configure({editing:false})}
    edit={()=>configure({editing:true})} add={()=>configure({editing:true,append:true})}
    resume={index=>{
      scrollContentToTop();
      if(index===-1&&j.paused){
        configure({editing:false,template:j.paused});
        return;
      }
      if(index===undefined){
        if(j.builder)configure({editing:j.builder.editing,resume:true});
        else if(j.goalDraft)configure({editing:false,resume:true,initial:j.goalDraft});
        else configure({editing:true,resume:true,source:j.draft,append:true});
        return;
      }
      const previous=j.history?.[index]?.goal;
      if(!previous)return;
      if(previous.source==="TRAINER"){
        const template=api?.data?.plans.find(r=>r.id===previous.id)?.approved;
        if(template)configure({editing:false,template});
        return;
      }
      const start=Math.max(today,(j.phases.at(-1)?.end??0)+day);
      const latest=Object.keys(j.body).map(Number).filter(d=>d<=today).sort((a,b)=>b-a)[0];
      configure({editing:false,initial:{...previous,start,end:start+previous.end-previous.start,
        baseline:{...previous.baseline,...j.body[latest]}}});
    }}/>;
  const archive=j.history?.find(h=>h.starts.includes(phase.start));
  const archived=!!archive;
  const parent=archive?.goal??api?.data?.plans.find(r=>r.id===phase.goalId)?.approved?.goal??j.goal;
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
    scrollContentToTop();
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
      <Tabs value={tab==="results"?"overview":tab} onValueChange={value=>change(value)}><TabsList>
      {Object.entries({overview:tr("Tổng quan","Overview","概要"),plan:tr("Tập luyện","Training","運動"),food:tr("Dinh dưỡng","Nutrition","栄養"),recovery:tr("Thói quen & phục hồi","Habits & recovery","習慣・回復"),body:"InBody & Photos"}).map(([k,v])=><TabsTrigger key={k} value={k}>{v}</TabsTrigger>)}
      </TabsList></Tabs>
      {parent?.source!=="TRAINER"&&(tab==="overview"||tab==="results")&&(archive?.closed??today)>=phase.end&&<PhaseReview {...{j,phase,today,save,select}}
        body={()=>change("body")} create={source=>configure({source,editing:true,append:true})}/>}
      {(tab==="overview"||tab==="results")&&<PhaseOverview {...{j,phase,today,labels}} metrics={indicators(true)}
        body={()=>change("body")} openDay={openDay}/>}
      {tab==="plan"&&<Card className="p-5"><div className={grid}>{indicators(false)}</div></Card>}
      {tab==="plan"&&<PhaseTraining {...{j,phase,labels,openDay}} today={archive?.closed??today} date={input>=phase.start&&input<=phase.end?input:today} choose={choosePhaseDay}/>}
      {tab==="food"&&<PhaseNutrition {...{j,phase}} today={archive?.closed??today} date={input>=phase.start&&input<=phase.end?input:archive?.closed??today} choose={choosePhaseDay} openDay={d=>openDay(d,"nutrition")}/>}
      {tab==="recovery"&&<PhaseHabits {...{j,phase}} today={archive?.closed??today} date={input>=phase.start&&input<=phase.end?input:archive?.closed??today} choose={choosePhaseDay} openDay={d=>openDay(d,"habits")}/>}
    {tab==="body" && <>
      <PhaseBody key={phase.start} body={j.body} dates={past.filter(d=>j.body[d])}/>
      {!archived&&past.length>0&&<Card surface="dense" className="p-5"><form className={grid} onSubmit={async e=>{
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
        {parent?.source!=="TRAINER"&&!archived&&!j.reviews?.[phase.start]&&phase.start>today&&<Button variant="secondary" onClick={()=>configure({source:phase,editing:true})}>{tr("Sửa kế hoạch","Edit plan","編集")}</Button>}
        {j.goal&&j.goal.source!=="TRAINER"&&<Button variant="outline" onClick={()=>configure({source:phase,editing:true,append:true})}>{tr("Sao chép","Copy","複製")}</Button>}
      </div>
    </div>}
  </>
}


