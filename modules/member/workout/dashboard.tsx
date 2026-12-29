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

import type {MeasurementSave} from "./measurement-form";
import type {Setup} from "./planner";
import {PhaseTraining} from "./phase-training";
import {PhaseNutrition} from "./phase-nutrition";
import {PerformanceTrend,PhaseHeader,PhaseOverview} from "./phase-overview";
import {useSearchParams} from "next/navigation";
import {useJournal} from "./use-journal";

import {PhaseHabits} from "./phase-habits";
import { estimate, recordedCalories } from "./planning";
import {splitLabels} from "./workout-splits";
import { ExerciseForm } from "./exercise-form";
import {useProfileStore} from "../profile/hooks/useProfile";
import {Planner} from "./planner";
import {JournalPanel} from "./journal-panels";
import {daily} from "./tracking";
import {Photos} from "./photos";
import {PhaseReview} from "./phase-review";
import {WorkoutEntryDialog} from "./workout-entry-dialog";
import {SessionSets} from "./session-sets";
import {JournalSync} from "./journal-sync";
import {journalBody,journalFooter} from "./journal-layout";
import {Button} from "@/components/ui/button";
import {Card} from "@/components/ui/card";
import {Progress} from "@/components/ui/progress";
import {Skeleton} from "@/components/ui/skeleton";
import {Tabs,TabsList,TabsTrigger} from "@/components/ui/tabs";
import {useClasses} from "../classes/hooks/use-classes";
import {day,midnight} from "../classes/schedule";
import {exercises} from "../explore/data/mockData";
import {iso,parse,phaseAt,plan,status,sets,volume,type Journal,type Row,type Log} from "./model";

export function Today(){return <Dashboard home/>}
export default function Workout(){return <Dashboard/>}

function Dashboard({home=false}:{home?:boolean}){
  const {id,now,tr,data,error,failed,save}=useJournal(home);
  const api=useCoaching();
  const demo=id==="faliz:workout:v1:showcase";
  if(error || !id) return <p>{tr("Cần tài khoản hội viên","Member account required","会員限定")}</p>;
  if(!data || !now) return <Skeleton className="h-[650px]"/>;
  if(demo)return <Preview today={midnight(now)} j={data} home={home} save={save}/>;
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
    {!id.startsWith("faliz:workout:v1:showcase") && <JournalSync key={`sync:${id}`} {...{id,data,home}}/>}
  </div>
}

const names=[...new Set(["Squat","Bench Press","Deadlift","Leg Press","Lunges","Hip Thrust",...exercises.map(e=>e.name)])];
const groups="flex flex-wrap items-center gap-2";
const grid="grid gap-3 sm:grid-cols-2 lg:grid-cols-3";
function Preview({today,j,home,save}:{today:number;j:Journal;home:boolean;save:(j:Journal,date?:number)=>boolean}){
  const {tr,locale}=useClasses();
  return <div className={home?"min-w-0":"space-y-4 pb-20"}>
    {!home && <a href={"/"+locale+"/home"}>{tr("Dữ liệu mẫu · Thoát xem thử","Demo data · Exit preview","サンプル · 終了")} →</a>}
    <Workspace j={j} today={today} home={home} save={save}/>
  </div>
}

function Workspace({j,today,home,save,api}:{api?:Coaching;j:Journal;today:number;home:boolean;save:(j:Journal,date?:number)=>boolean}){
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
    if(next==="body"){
      url.searchParams.delete("date");
      scrollContentToTop();
    }
    url.searchParams.set("tab", next);
    window.history.pushState(null, "", url);
  }
  const input=parse(params.get("date")??"");
  const date=input>0&&input<=today?input:today;
  function pick(t:number,entry?:string){
    if(!Number.isFinite(t)||t>today)return;
    const url=new URL(location.href);
    url.searchParams.set("date",iso(t));
    url.searchParams.delete("history");
    url.searchParams.set("tab","history");
    if(entry)url.searchParams.set("entry",entry);
    else url.searchParams.delete("entry");
    window.history.replaceState(null,"",url);
  }
  const selected=Number(params.get("phase"));
  function select(start:number){
    const url=new URL(location.href);
    scrollContentToTop();
    url.searchParams.delete("entry");
    url.searchParams.set("tab","overview");
    url.searchParams.delete("date");
    if(start)url.searchParams.set("phase",String(start));else url.searchParams.delete("phase");
    window.history.pushState(null,"",url);
  }

  const current=plannedPhase(j,today);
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
    return <ExerciseForm modal split={r.split} {...{options,rows}} apply={next=>apply(next.map((row,i)=>i<rows.length?row:{...row,plannedExerciseId:null}))} weight={bodyWeight}/>;
  }
  const empty=!log.rows.length&&!log.cardio&&!log.minutes&&!log.finished;
  const entry=!log.finished&&<WorkoutEntryDialog {...{tr,log,patch,add}} secondary={!home&&!empty}/>;
  const JournalContainer=home?Card:"div";
  const journal=<JournalContainer key={d} className={home?"gap-4 p-5 h-[650px] overflow-y-auto":"flex min-h-0 flex-1 flex-col"}>
    <div className={home?"contents":journalBody}>
    {(home||r.split!=="auto")&&<strong>
      {home&&tr("Bài tập hôm nay","Today's workout","今日の運動")}
      {r.split!=="auto"&&<span className="text-primary-text">{home?" · ":""}{splitLabels[r.split]}</span>}
    </strong>}
    {empty?<div className="flex flex-1 flex-col items-center justify-center gap-2 py-6">
      <EmptyArt text={!p&&home?tr("Chưa thiết lập lịch tập cho hôm nay.","No workout scheduled for today.","今日のトレーニング予定はありません。"):
        !p?tr("Chưa thiết lập lịch tập cho ngày này.","No workout scheduled for this day.","この日のトレーニング予定はありません。"):
        r.targets?.aerobic[r.index]?tr("Mục tiêu cardio","Cardio target","有酸素運動の目標")+" · "+r.targets.aerobic[r.index]+" min":
        r.training?tr("Chưa có bài tập cho buổi này.","No exercises for this session yet.","このセッションにはまだ種目がありません。"):
        tr("Ngày nghỉ. Bạn vẫn có thể ghi thêm bài tập.","Rest day. You can still log a workout.","休息日です。トレーニングも記録できます。")}/>
      {home&&entry}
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

    {!!log.rows.length&&<SessionSets flat={!home} key={String(log.finished)} {...{log,targets,prior}} live={d===today} update={rows=>patch({rows})}/>}
    </>}
    </div>
    <div className={home?groups:journalFooter}>
      {!home && j.logs[d] && <Button className="mr-auto" variant="destructive" onClick={async ()=>{
        if(await ask(tr("Xóa kết quả?","Delete log?","削除？"))){const logs={...j.logs};delete logs[d];save({...j,logs},d)}
      }}>{tr("Xóa","Delete","削除")}</Button>}
      <div className={home?groups:"flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2"}>
        {log.finished && <Button variant={home?"outline":"default"} onClick={()=>patch({})}>{tr("Sửa buổi tập","Edit workout","トレーニングを編集")}</Button>}
        {home&&!empty&&entry}
        {!log.finished && !!log.rows.length && <Button variant={home?"outline":"ghost"} disabled={log.rows.some(r=>!r.reps)} onClick={()=>patch({rows:log.rows.map(r=>r.skipped?r:({...r,done:true}))})}>{tr("Chọn tất cả","Check all","全選択")}</Button>}
        {!home&&entry}
        {!empty&&!log.finished&&<Button disabled={(!done.length&&!log.cardio)||log.minutes<log.cardio} onClick={()=>patch({finished:true})}>{tr("Kết thúc buổi tập","Finish session","終了")}</Button>}
      </div>
    </div>
  </JournalContainer>;

  if(home) return journal;
  const saveMeasurement:MeasurementSave=async (time,body)=>{
    if(j.body[time]&&!await ask(tr("Thay kết quả?","Replace?","更新？")))return false;
    return save({...j,body:{...j.body,[time]:body}},time);
  };
  if(["history","nutrition","habits"].includes(tab))return <><MemberBreadcrumb journal/>
    <JournalPanel {...{j,d,today,pick,save,labels}} workout={journal}
      entry={params.get("entry") ?? (tab==="history"?null:tab)}>
    {p&&goalForDay?<div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"><strong>{goalForDay.name} · {goalForDay.trainerName??tr("Cá nhân","Personal","個人")}</strong>
      <div className={groups}>{p.goal}<Button variant="outline" onClick={()=>select(p.start)}>{tr("Xem Phase","View phase","詳細")}</Button></div></div>:
      available && <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"><span>{tr("Nhật ký ngoài kế hoạch","Unscheduled journal","予定外")}</span>
      <Button variant="outline" className="self-end" onClick={async()=>{
        if(await ask(tr("Liên kết ngày này với","Link this day to","関連付け")+" "+available.goal+"?"))save(linkDay(j,d,available),d)
      }}>{tr("Liên kết kế hoạch","Link plan","予定と連携")}</Button></div>}
    </JournalPanel>
  </>;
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
  function openDay(d:number,destination:"history"|"nutrition"|"habits"="history"){
    const url=new URL(location.href);
    url.searchParams.set("entry",destination);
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
  return <>
    <MemberBreadcrumb detail={phase.goal} onBack={backToGoals}/>
    {phase&&<div key={phase.start} className="space-y-4">
      <Tabs value={tab==="results"?"overview":tab} onValueChange={value=>change(value)}><TabsList>
      {Object.entries({overview:tr("Tổng quan","Overview","概要"),plan:tr("Tập luyện","Training","運動"),food:tr("Dinh dưỡng","Nutrition","栄養"),recovery:tr("Thói quen & phục hồi","Habits & recovery","習慣・回復"),body:"InBody & Photos"}).map(([k,v])=><TabsTrigger key={k} value={k}>{v}</TabsTrigger>)}
      </TabsList></Tabs>
      {(tab==="overview"||tab==="results")&&<PhaseHeader {...{j,phase,today}} goalName={parent?.name} baseline={parent?.baseline}>
        {parent?.source!=="TRAINER"&&(archive?.closed??today)>=phase.end&&<PhaseReview {...{j,phase,today,save,select}}
        body={()=>change("body")} create={source=>configure({source,editing:true,append:true})}/>}
      </PhaseHeader>}
      {(tab==="overview"||tab==="results")&&<PhaseOverview {...{j,phase,today,labels}} openDay={openDay}/>}
      {tab==="plan"&&<PerformanceTrend {...{j,phase}} today={archive?.closed??today}/>}
      {tab==="plan"&&<PhaseTraining {...{j,phase,labels,openDay}} today={archive?.closed??today} date={input>=phase.start&&input<=phase.end?input:today} choose={choosePhaseDay}/>}
      {tab==="food"&&<PhaseNutrition {...{j,phase}} today={archive?.closed??today} date={input>=phase.start&&input<=phase.end?input:archive?.closed??today} choose={choosePhaseDay} openDay={d=>openDay(d,"nutrition")}/>}
      {tab==="recovery"&&<PhaseHabits {...{j,phase}} today={archive?.closed??today} date={input>=phase.start&&input<=phase.end?input:archive?.closed??today} choose={choosePhaseDay} openDay={d=>openDay(d,"habits")}/>}
      {tab==="body" && <Photos today={today} activePhase={current} phases={j.phases} save={saveMeasurement}/>}
      {tab!=="body" && <div className="flex flex-wrap justify-end gap-2">
        {parent?.source!=="TRAINER"&&!archived&&!j.reviews?.[phase.start]&&phase.start>today&&<Button variant="secondary" onClick={()=>configure({source:phase,editing:true})}>{tr("Sửa kế hoạch","Edit plan","編集")}</Button>}
        {j.goal&&j.goal.source!=="TRAINER"&&<Button variant="outline" onClick={()=>configure({source:phase,editing:true,append:true})}>{tr("Sao chép","Copy","複製")}</Button>}
      </div>}
    </div>}
  </>
}


