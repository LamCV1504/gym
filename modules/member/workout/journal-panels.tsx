"use client";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import {splitLabels} from "./workout-splits";
import {trainingProgress} from "./tracking";
import {HabitJournal} from "./habit-journal";
import {heading} from "./goal-charts";
import {X,CalendarDays,ChevronLeft,ChevronRight,Dumbbell,Utensils,CheckCheck,Flame,Timer,Weight} from "lucide-react";
import { useTranslation } from "react-i18next";
import {NutritionJournal} from "./nutrition-journal";
import { Button } from "@/components/ui/button";
import { Card,CardHeader,CardTitle,CardContent,CardDescription } from "@/components/ui/card";
import { useState } from "react";
import { format as formatDate, parseISO } from "date-fns";
import { enUS, ja, vi } from "date-fns/locale";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";

import { Progress } from "@/components/ui/progress";
import { useClasses } from "../classes/hooks/use-classes";
import { monday,day,format } from "../classes/schedule";
import { days,iso,parse,sets,volume,status,type Journal } from "./model";
import { daily,average,energy } from "./tracking";
import type { Save } from "./use-journal";

const weights = { training:40, nutrition:35, habits:25 };

export function adherenceStats(j:Journal,dates:number[]){
  const records=dates.map(d=>daily(j,d));
  const due=dates.filter((_,i)=>records[i].training);
  const completed=due.filter(d=>j.logs[d]?.finished).length;
  const all=dates.filter(d=>j.logs[d]?.finished).length;
  const nutrition=average(records.flatMap(r=>r.macroScore==null?[]:[r.macroScore]));
  const recovery=average(records.flatMap(r=>r.habitScore==null?[]:[r.habitScore]));
  const scores=[
    [average(due.map(d=>trainingProgress(j,d).score??0)),weights.training],[nutrition,weights.nutrition],[recovery,weights.habits]
  ] as const;
  const valid=scores.filter(([n])=>n!==null);
  const adherence=valid.length?valid.reduce((s,[v,w])=>s+(v??0)*w,0)/valid.reduce((s,[,w])=>s+w,0):null;
  return {adherence,training:scores[0][0],nutrition,recovery,all,completed,due,records};
}

type JournalProps = {
  j:Journal; d:number; today:number; pick:(date:number,entry?:string)=>void;
  save:Save; workout:React.ReactNode; entry:string|null;
  labels:Record<string,string>; children:React.ReactNode;
};

const pct=(v:number|null)=>v==null?"—":Math.round(100*v)+"%";

export function JournalPanel(props:JournalProps){
  const {j,d,today,pick,entry}=props;
  const week=days(monday(d),monday(d)+6*day);
  const {tr,locale}=useClasses();
  const dates=week.filter(date=>date<=today);
  const {adherence,training,nutrition,recovery,all,completed,due,records}=adherenceStats(j,dates);
  const logged=tr("Ngày đã ghi","Days logged","記録日数");
  const sections=[
    {name:tr("Tập luyện","Training","運動"),icon:Dumbbell,score:training,weight:weights.training,
      accent:"text-orange-700 dark:text-orange-300",gradient:"from-orange-600 to-amber-400",
      detail:tr("Theo lịch","Scheduled","予定")+": "+(due.length?completed+"/"+due.length:"—")+" · "+all+" "+tr("buổi","sessions","回")},
    {name:tr("Dinh dưỡng","Nutrition","栄養"),icon:Utensils,score:nutrition,weight:weights.nutrition,
      accent:"text-teal-700 dark:text-teal-300",gradient:"from-teal-600 to-emerald-400",
      detail:logged+": "+records.filter(r=>r.meals.length).length+"/"+dates.length},
    {name:tr("Thói quen","Habits","習慣"),icon:CheckCheck,score:recovery,weight:weights.habits,
      accent:"text-violet-700 dark:text-violet-300",gradient:"from-violet-600 to-fuchsia-400",
      detail:logged+": "+records.filter(r=>Object.values(r.values).some(v=>v!=null)).length+"/"+dates.length}
  ];
  const metrics = [
    [Weight,tr("Khối lượng","Volume","総負荷"), dates.reduce((sum,d)=>sum+volume(sets(j.logs[d])),0).toLocaleString(locale), "kg"],
    [Timer,"Cardio", dates.reduce((sum,d)=>sum+(j.logs[d]?.cardio??0),0), tr("phút","min","分")],
    [Flame,tr("Tiêu hao","Burned","消費"), dates.some(d=>j.logs[d]?.burned!=null)
      ? dates.reduce((sum,d)=>sum+(j.logs[d]?.burned??0),0).toLocaleString(locale) : "—", "kcal"],
  ] as const;
  return <Card data-weekly-journal="" className="flex-auto">
    <CardHeader>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <CardTitle className={heading}>{tr("Tuân thủ trong tuần","Weekly adherence","週間達成率")}</CardTitle>
          <strong className="text-2xl font-bold tracking-tight text-primary-text tabular-nums">{pct(adherence)}</strong>
        </div>
        <WeekPicker date={d} {...{today,pick}}/>
      </div>
    </CardHeader>
    <CardContent className="@container flex flex-auto flex-col">
    <div className="grid gap-3 @min-[58rem]:gap-x-6 @min-[58rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
      <figure className="flex min-w-0 flex-col" aria-label={tr("Tuân thủ từng ngày","Daily adherence","日別達成率")}>
        <div className="grid grow grid-cols-7 gap-1 @sm:gap-3">
          {week.map(date=>{
            const future=date>today;
            const score=future?null:adherenceStats(j,[date]).adherence;
            const open=entry==="summary" && date===d;
            const title=format(date,locale,{weekday:"long",day:"numeric",month:"long"})+" · "+pct(score);
            return <Popover key={date} open={open} onOpenChange={next=>{
              if(next)pick(date,"summary");
              else if(open)pick(date);
            }}>
              <PopoverTrigger disabled={future} aria-label={title}
                className="flex min-w-0 flex-col items-center gap-1.5 rounded-lg py-1.5 text-[10px] tabular-nums transition-colors enabled:cursor-pointer enabled:hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 aria-expanded:bg-primary/15 @sm:text-xs">
                <span className="font-semibold">{pct(score)}</span>
                <span className={`flex min-h-24 grow w-full relative max-w-8 items-end overflow-hidden rounded-lg ${future?"border border-dashed border-foreground/20":"bg-foreground/[.07]"}`}>
                  {score!=null && <span className="absolute bottom-0 w-full rounded-lg bg-linear-to-t from-orange-600 via-orange-500 to-amber-300 motion-safe:transition-[height] motion-safe:duration-500 dark:from-orange-700 dark:to-orange-300"
                    style={{height:Math.min(100,score*100)+"%"}}/>}
                </span>
                <span className={date===today?"font-bold text-primary-text":"text-muted-foreground"}>{format(date,locale,{weekday:"short"})}</span>
                <span className={`grid size-6 place-items-center rounded-full font-semibold ${open?"bg-primary text-primary-foreground":date===today?"bg-primary/10 text-primary-text":""}`}>{iso(date).slice(8)}</span>
              </PopoverTrigger>
              {open && <DayDetail {...props}/>}
            </Popover>;
          })}
        </div>
        <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {sections.map(({name,weight,gradient})=><li key={name} className="flex items-center gap-1.5">
            <span aria-hidden className={`size-2 rounded-full bg-linear-to-r ${gradient}`}/>
            {name} {weight}%
          </li>)}
        </ul>
      </figure>
      <div className="flex min-w-0 flex-col justify-center gap-3 @min-[58rem]:border-l @min-[58rem]:pl-6">
        <div className="grid gap-3 @min-[30rem]:grid-cols-3">
          {sections.map(({name,icon:Icon,score,detail,accent,gradient})=>
            <div key={name} className="space-y-3 rounded-xl border border-foreground/10 bg-foreground/[.025] p-3">
              <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                <span className={`grid size-7 place-items-center rounded-lg bg-current/10 ${accent}`}><Icon size={16} aria-hidden/></span>
                {name}
                <strong className={`ml-auto text-base tabular-nums ${accent}`}>{pct(score)}</strong>
              </div>
              <Progress value={100*(score??0)} aria-label={name}
                className="[&_[data-slot=progress-track]]:h-2 [&_[data-slot=progress-track]]:bg-foreground/10"
                indicatorClassName={`rounded-full bg-linear-to-r ${gradient}`}/>
              <CardDescription className="text-xs">{detail}</CardDescription>
            </div>)}
        </div>
        <dl className="grid grid-cols-3 divide-x rounded-xl bg-linear-to-r from-foreground/[.07] to-foreground/[.035] py-3">
          {metrics.map(([Icon,label,value,unit])=><div key={label} className="min-w-0 px-2 text-center @sm:px-4">
            <dt className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <Icon size={14} className="hidden @sm:block" aria-hidden/>{label}
            </dt>
            <dd className="mt-1 text-base font-semibold tabular-nums @sm:text-xl">{value} <span className="text-xs font-normal text-muted-foreground">{unit}</span></dd>
          </div>)}
        </dl>
      </div>
    </div>
    <WeekLog {...props} week={week}/>
    </CardContent>
  </Card>;
}

function WeekLog({j,d,today,labels,entry,pick,week,save,workout}:JournalProps & {week:number[]}){
  const {tr,locale}=useClasses();
  const {t}=useTranslation();
  const missing=tr("Chưa ghi nhận","Not logged","未記録");
  const categories=[
    ["history",Dumbbell,tr("Tập luyện","Training","運動")],
    ["nutrition",Utensils,t("home.daily.nutrition")],
    ["habits",CheckCheck,t("home.daily.habits")]
  ] as const;
  const active=categories.find(([key])=>key===entry);
  return <div className="@container mt-5 flex grow-[2] flex-col gap-4 border-t pt-4">
        <div className="grid grid-cols-7 gap-1">{week.map(date=>
          <Button key={date} className="min-w-0 px-0" size="sm" disabled={date>today} aria-label={iso(date)} aria-pressed={date===d}
            variant={date===d?"default":"outline"} onClick={()=>pick(date,"summary")}>
            <span className="hidden @2xl:block">{format(date,locale,{weekday:"short"})}</span>{iso(date).slice(8)}
          </Button>)}</div>
        {categories.map(([key,Icon,name])=><div key={key} className="flex grow flex-col gap-2">
          <CardDescription className="flex items-center gap-2"><Icon size={16}/>{name}</CardDescription>
          <div className="grid grow grid-cols-7 gap-1">{week.map(date=>{
            const row=daily(j,date);
            const state=status(j,date,today);
            const count=key==="nutrition"?row.meals.length:Object.values(row.values).filter(v=>v!=null).length;
            const recorded=key==="history"?["completed","active","partial"].includes(state):count>0;
            const text=key==="history"?labels[state]:count?String(count):missing;
            const stats=key==="history"?trainingProgress(j,date):null;
            const symbol=stats?.planned?stats.performed+"/"+stats.planned:key==="history"?({completed:"✓",active:"◐",partial:"◐",rest:"○",scheduled:"◷",missed:"×",free:"—"})[state]:count||"—";
            const split=key==="history"?splitLabels[row.split]:"";
            const title=[iso(date),name,split,text].filter(Boolean).join(" · ");
            return <Button key={date} className="h-auto min-h-8 min-w-0 flex-col gap-0.5 px-0.5 py-1" size="sm" disabled={date>today} aria-pressed={d===date&&entry===key}
              title={title} aria-label={title} variant={d===date&&entry===key?"default":recorded?"secondary":"ghost"}
              aria-haspopup="dialog" onClick={()=>pick(date,key)}>{date>today?"…":symbol}{split&&<span className="max-w-full truncate text-[10px] sm:text-xs">{split}</span>}</Button>;
          })}</div>
        </div>)}
        <CardDescription>{tr("✓ Hoàn thành · ◐ Đang tập / một phần · ○ Nghỉ · ◷ Có lịch · × Bỏ buổi. Hai hàng dưới là số bữa ăn và thói quen đã ghi.","✓ Done · ◐ In progress / partial · ○ Rest · ◷ Scheduled · × Missed. Numbers count logged meals and habits.","✓ 完了 · ◐ 進行中・一部 · ○ 休み · ◷ 予定 · × 未実施。数字は食事・習慣の記録数。")}</CardDescription>
    {active && <Dialog open onOpenChange={open=>{if(!open)pick(d)}}>
      <DialogContent className="inset-0 m-auto flex h-[min(44rem,92dvh)] w-[94vw] max-w-3xl flex-col overflow-hidden rounded-2xl">
        <div className="shrink-0 px-5 py-4">
          <DialogHeader title={active[2]+" · "+format(d,locale,{weekday:"short",day:"numeric",month:"long",year:"numeric"})}
            closeLabel={tr("Đóng","Close","閉じる")} onClose={()=>pick(d)}/>
        </div>
        <div key={d} className="flex min-h-0 flex-1 flex-col">
          {entry==="history" && workout}
          {entry==="nutrition" && <NutritionJournal {...{j,d,save}} onCancel={()=>pick(d)}/>}
          {entry==="habits" && <HabitJournal {...{j,d,save}}/>}
        </div>
      </DialogContent>
    </Dialog>}
  </div>;
}

function WeekPicker({date,today,pick}:{date:number;today:number;pick:(date:number)=>void}) {
  const {locale,tr}=useClasses();
  const [open,setOpen]=useState(false);
  const start=monday(date);
  const end=start+6*day;
  // Convert calendar dates without shifting the gym's Vietnam dates to the browser timezone.
  const from=parseISO(iso(start));
  const to=parseISO(iso(end));
  const range=formatDate(from,"dd/MM/yyyy")+" – "+formatDate(to,"dd/MM/yyyy");
  const currentWeekEnd=parseISO(iso(monday(today)+6*day));
  function selectWeek(first:number) {
    pick(Math.min(today,first+(date-start)));
    setOpen(false);
  }

  return <div className="ml-auto flex min-w-0 items-center justify-end gap-1 sm:gap-2">
    <Button size="icon" variant="outline" aria-label={tr("Tuần trước","Previous week","前週")}
      onClick={()=>selectWeek(start-7*day)}><ChevronLeft/></Button>
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="outline" className="min-w-0 gap-1 px-1 text-xs tabular-nums sm:gap-2 sm:px-3 sm:text-sm"/>}
        aria-label={tr("Chọn tuần","Select week","週を選択")+" · "+range}>
        <CalendarDays aria-hidden className="hidden sm:block"/>
        <span aria-live="polite">{range}</span>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar mode="range" weekStartsOn={1} showOutsideDays
          locale={locale==="vi"?vi:locale==="ja"?ja:enUS}
          defaultMonth={parseISO(iso(date))} endMonth={currentWeekEnd}
          selected={{from,to}} disabled={{after:currentWeekEnd}}
          classNames={{week:"mt-1 flex w-full rounded-lg has-[button:enabled]:hover:bg-primary/15 focus-within:bg-primary/10"}}
          onSelect={(_,clicked)=>selectWeek(monday(parse(formatDate(clicked,"yyyy-MM-dd"))))}/>
      </PopoverContent>
    </Popover>
    <Button size="icon" variant="outline" aria-label={tr("Tuần sau","Next week","翌週")}
      disabled={end>=today} onClick={()=>selectWeek(start+7*day)}><ChevronRight/></Button>
  </div>;
}

function DayDetail({j,d,today,pick,labels,children}:JournalProps){
  const {tr,locale}=useClasses();
  const {t}=useTranslation();
  const {adherence,training,nutrition,recovery,records}=adherenceStats(j,[d]);
  const record=records[0];
  const log=j.logs[d];
  const done=sets(log);
  const number=new Intl.NumberFormat(locale,{maximumFractionDigits:1});
  const missing=tr("Chưa ghi nhận","Not logged","未記録");
  const habits=record.visibleHabits.filter(h=>h.value!=null);
  const items=[
    {
      key:"history",name:tr("Tập luyện","Training","運動"),icon:Dumbbell,accent:"text-orange-700 dark:text-orange-300",score:training,
      detail:[labels[status(j,d,today)],record.split!=="auto" && splitLabels[record.split],
        done.length>0 && number.format(volume(done))+" kg",log?.cardio && "Cardio "+log.cardio+" min",
        log?.burned && number.format(log.burned)+" kcal"].filter(Boolean).join(" · "),
    },
    {
      key:"nutrition",name:t("home.daily.nutrition"),icon:Utensils,accent:"text-teal-700 dark:text-teal-300",score:nutrition,
      detail:record.meals.length ? [
        tr(record.meals.length+" bữa",record.meals.length+" meals",record.meals.length+"食"),
        number.format(energy(record.macros))+" kcal",
        "Protein "+number.format(record.macros.protein)+" g",
      ].join(" · ") : missing,
    },
    {
      key:"habits",name:t("home.daily.habits"),icon:CheckCheck,accent:"text-violet-700 dark:text-violet-300",score:recovery,
      detail:habits.map(h=>t("home.daily."+h.key,{defaultValue:h.key})+" "+number.format(h.value!)+" "+h.unit).join(" · ") || missing,
    },
  ];
  return <PopoverContent sideOffset={8}
    className="max-h-[min(80dvh,var(--available-height))] max-w-[calc(100vw-1.5rem)] gap-0 overflow-hidden rounded-2xl p-0 shadow-xl w-[25rem]">
    <div className="flex shrink-0 items-center gap-2 border-b px-4 py-3">
      <div className="min-w-0 flex-1">
        <PopoverTitle>{format(d,locale,{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</PopoverTitle>
        <p className="text-xs text-muted-foreground">{record.phase?.goal ?? labels.free}</p>
      </div>
      <strong className="text-lg text-primary-text">{pct(adherence)}</strong>
      <Button size="icon" variant="ghost" aria-label={tr("Đóng","Close","閉じる")} onClick={()=>pick(d)}><X/></Button>
    </div>
    <div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain p-3">
      <div className="divide-y">
        {items.map(({key,name,icon:Icon,score,detail,accent})=>
          <button type="button" key={key} className="flex w-full items-center gap-3 px-1 py-3 text-left hover:bg-muted/60"
            onClick={()=>pick(d,key)}>
            <Icon size={18} className={`shrink-0 ${accent}`} aria-hidden/>
            <span className="min-w-0 flex-1 space-y-1">
              <span className="flex justify-between gap-2 font-semibold">{name}<span className={accent}>{pct(score)}</span></span>
              <span className="block text-xs leading-relaxed text-muted-foreground">{detail}</span>
            </span>
            <ChevronRight size={16} className="shrink-0 text-muted-foreground" aria-hidden/>
          </button>)}
      </div>
      {children}
    </div>
  </PopoverContent>;
}
