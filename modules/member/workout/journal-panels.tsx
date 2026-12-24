"use client";
import {splitLabels} from "./workout-splits";
import {trainingProgress} from "./tracking";
import {HabitJournal} from "./habit-journal";
import {heading} from "./goal-charts";
import {ChevronLeft,ChevronRight,Dumbbell,Utensils,CheckCheck} from "lucide-react";
import { useTranslation } from "react-i18next";
import {NutritionJournal} from "./nutrition-journal";
import { Button } from "@/components/ui/button";
import { Card,CardHeader,CardTitle,CardContent,CardDescription } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-time-picker";

import { Progress } from "@/components/ui/progress";
import { Tabs,TabsList,TabsTrigger } from "@/components/ui/tabs";
import { useClasses } from "../classes/hooks/use-classes";
import { monday,day,format } from "../classes/schedule";
import { days,iso,parse,sets,volume,status,type Journal } from "./model";
import { daily,average } from "./tracking";
import type { Save } from "./use-journal";

export function adherenceStats(j:Journal,dates:number[]){
  const records=dates.map(d=>daily(j,d));
  const due=dates.filter((_,i)=>records[i].training);
  const completed=due.filter(d=>j.logs[d]?.finished).length;
  const all=dates.filter(d=>j.logs[d]?.finished).length;
  const nutrition=average(records.flatMap(r=>r.macroScore==null?[]:[r.macroScore]));
  const recovery=average(records.flatMap(r=>r.habitScore==null?[]:[r.habitScore]));
  const scores=[
    [average(due.map(d=>trainingProgress(j,d).score??0)),40],[nutrition,35],[recovery,25]
  ] as const;
  const valid=scores.filter(([n])=>n!==null);
  const adherence=valid.length?valid.reduce((s,[v,w])=>s+(v??0)*w,0)/valid.reduce((s,[,w])=>s+w,0):null;
  return {adherence,training:scores[0][0],nutrition,recovery,all,completed,due,records};
}

export function Summary({j,dates}:{j:Journal;dates:number[]}){
  const {tr}=useClasses();
  const {adherence,training,nutrition,recovery,all,completed,due,records}=adherenceStats(j,dates);
  const logged=tr("Ngày đã ghi","Days logged","記録日数");
  const sections=[
    {name:tr("Tập luyện","Training","運動"),icon:Dumbbell,score:training,
      detail:tr("Theo lịch","Scheduled","予定")+": "+(due.length?completed+"/"+due.length:"—")+" · "+all+" "+tr("buổi","sessions","回")},
    {name:tr("Dinh dưỡng","Nutrition","栄養"),icon:Utensils,score:nutrition,
      detail:logged+": "+records.filter(r=>r.meals.length).length+"/"+dates.length},
    {name:tr("Thói quen","Habits","習慣"),icon:CheckCheck,score:recovery,
      detail:logged+": "+records.filter(r=>Object.values(r.values).some(v=>v!=null)).length+"/"+dates.length}
  ];
  const pct=(v:number|null)=>v==null?"—":Math.round(100*v)+"%";
  return <Card size="sm"><CardHeader>
    <CardTitle className={heading}>{tr("Tuân thủ trong tuần","Weekly adherence","週間達成率")} · {pct(adherence)}</CardTitle>
    <CardDescription>{tr("Tập 40% · Dinh dưỡng 35% · Thói quen 25%. Chỉ tiêu chưa ghi được tính 0%.","Training 40% · Nutrition 35% · Habits 25%. Missing entries count as zero.","運動40%・栄養35%・習慣25%。未記録は0%。")}</CardDescription>
  </CardHeader>
  <CardContent className="grid gap-3 sm:grid-cols-3">
    {sections.map(({name,icon:Icon,score,detail})=><div key={name} className="space-y-2">
      <div className="flex items-center gap-2"><Icon size={16}/>{name}<strong>{pct(score)}</strong></div>
      {score!=null&&<Progress value={100*score}/>}
      <CardDescription>{detail}</CardDescription>
    </div>)}
  </CardContent>
  <CardContent><CardDescription>
    {tr("Khối lượng","Volume","総負荷")}: {dates.reduce((s,d)=>s+volume(sets(j.logs[d])),0)} kg · Cardio: {dates.reduce((s,d)=>s+(j.logs[d]?.cardio??0),0)} min · {tr("Tiêu hao","Burned","消費")}: {dates.some(d=>j.logs[d]?.burned!=null)?dates.reduce((s,d)=>s+(j.logs[d]?.burned??0),0):"—"} kcal
  </CardDescription></CardContent></Card>;
}

export function JournalPanel({j,d,today,pick,save,workout,tab,change,labels}:{
  j:Journal;d:number;today:number;pick:(date:number)=>void;save:Save;workout:React.ReactNode;
  tab:string;change:(tab:string,date?:number)=>void;labels:Record<string,string>;
}){
  const {tr,locale}=useClasses();
  const {t}=useTranslation();
  const week=days(monday(d),monday(d)+6*day);
  const r=daily(j,d);
  const missing=tr("Chưa ghi nhận","Not logged","未記録");
  return <>
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className={heading}>{iso(week[0])} → {iso(week[6])}</CardTitle>
          <div className="flex items-center gap-2">
            <Button size="icon" variant="outline" aria-label={tr("Tuần trước","Previous week","前週")} onClick={()=>pick(d-7*day)}><ChevronLeft/></Button>
            <Button variant="secondary" onClick={()=>pick(today)}>{tr("Hôm nay","Today","今日")}</Button>
            <Button size="icon" variant="outline" aria-label={tr("Tuần sau","Next week","翌週")} disabled={week[6]>=today} onClick={()=>pick(Math.min(today,d+7*day))}><ChevronRight/></Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-7 gap-1">{week.map(date=>
          <Button key={date} className="px-1" size="sm" disabled={date>today} aria-label={iso(date)} aria-pressed={date===d}
            variant={date===d?"default":"outline"} onClick={()=>pick(date)}>
            <span className="hidden sm:block">{format(date,locale,{weekday:"short"})}</span>{iso(date).slice(8)}
          </Button>)}</div>
        {([
          ["history",Dumbbell,tr("Tập luyện","Training","運動")],
          ["nutrition",Utensils,t("home.daily.nutrition")],
          ["habits",CheckCheck,t("home.daily.habits")]
        ] as const).map(([key,Icon,name])=><div key={key} className="space-y-2">
          <CardDescription className="flex items-center gap-2"><Icon size={16}/>{name}</CardDescription>
          <div className="grid grid-cols-7 gap-1">{week.map(date=>{
            const row=daily(j,date);
            const state=status(j,date,today);
            const count=key==="nutrition"?row.meals.length:Object.values(row.values).filter(v=>v!=null).length;
            const recorded=key==="history"?["completed","active","partial"].includes(state):count>0;
            const text=key==="history"?labels[state]:count?String(count):missing;
            const stats=key==="history"?trainingProgress(j,date):null;
            const symbol=stats?.planned?stats.performed+"/"+stats.planned:key==="history"?({completed:"✓",active:"◐",partial:"◐",rest:"○",scheduled:"◷",missed:"×",free:"—"})[state]:count||"—";
            const split=key==="history"?splitLabels[row.split]:"";
            const title=[iso(date),name,split,text].filter(Boolean).join(" · ");
            return <Button key={date} className="h-auto min-h-8 min-w-0 flex-col gap-0.5 px-0.5 py-1" size="sm" disabled={date>today} aria-pressed={d===date&&tab===key}
              title={title} aria-label={title} variant={d===date&&tab===key?"default":recorded?"secondary":"ghost"}
              onClick={()=>change(key,date)}>{date>today?"…":symbol}{split&&<span className="max-w-full truncate text-[10px] sm:text-xs">{split}</span>}</Button>;
          })}</div>
        </div>)}
        <CardDescription>{tr("✓ Hoàn thành · ◐ Đang tập / một phần · ○ Nghỉ · ◷ Có lịch · × Bỏ buổi. Hai hàng dưới là số bữa ăn và thói quen đã ghi.","✓ Done · ◐ In progress / partial · ○ Rest · ◷ Scheduled · × Missed. Numbers count logged meals and habits.","✓ 完了 · ◐ 進行中・一部 · ○ 休み · ◷ 予定 · × 未実施。数字は食事・習慣の記録数。")}</CardDescription>
      </CardContent>
    </Card>
    <Summary j={j} dates={week.filter(date=>date<=today)}/>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <strong>{format(d,locale,{weekday:"long",day:"numeric",month:"long"})}</strong>
        <CardDescription>{r.phase ? r.phase.goal+" · "+tr("Tuần","Week","週")+" "+(1+Math.floor((d-r.phase.start)/day/7)):labels.free}</CardDescription>
      </div>
      <div><DatePicker aria-label={tr("Ngày","Date","日付")} max={iso(today)} value={iso(d)} required onValueChange={date=>pick(parse(date))}/></div>
    </div>
    <Tabs value={tab} onValueChange={value=>change(value)}><TabsList>
      <TabsTrigger value="history">{tr("Tập luyện","Training","運動")}</TabsTrigger>
      <TabsTrigger value="nutrition">{t("home.daily.nutrition")}</TabsTrigger>
      <TabsTrigger value="habits">{t("home.daily.habits")}</TabsTrigger>
    </TabsList></Tabs>
    {tab==="history" && workout}
    {tab==="nutrition"&&<NutritionJournal key={d} {...{j,d,save}}/>}
    {tab==="habits"&&<HabitJournal key={d} {...{j,d,save}}/>}
  </>;
}
