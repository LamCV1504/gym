"use client";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card,CardHeader,CardTitle,CardContent,CardDescription } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-time-picker";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useClasses } from "../classes/hooks/use-classes";
import { day } from "../classes/schedule";
import { useProfileStore } from "../profile/hooks/useProfile";
import { iso,parse,type Journal,type Targets,type Phase,type Body } from "./model";
import { energy,nutrients,units } from "./tracking";
import {Field} from "./fields";
import {heading} from "./goal-charts";
import {activePhases,type Goal} from "./model";

export const emptyPlan = ():Targets=>({
  training:{protein:0,carbs:0,fat:0},rest:{protein:0,carbs:0,fat:0},
  habits:{sleep:0,water:0,steps:0,mobility:0},burn:Array(7).fill(0),
  duration:Array(7).fill(0),aerobic:Array(7).fill(0),increase:0
});

export function Overall({j,today,submit,cancel,editing,initial,fromPlan,prior}:{j:Journal;today:number;submit:(goal:Goal)=>void;cancel:()=>void;editing:boolean;initial?:Goal;fromPlan?:boolean;prior?:Phase[]}){
  const {tr}=useClasses();
  const {t}=useTranslation();
  const profile=useProfileStore(s=>s.profile);
  const [second,setSecond]=useState(!!fromPlan);
  const [error,setError]=useState("");
  const goal=initial??(editing?j.goal:undefined);
  const phases=prior??(editing||!j.goal?activePhases(j):[]);
  const start=goal?.start??phases[0]?.start??Math.max(today,(j.phases.at(-1)?.end??0)+day);
  const latest=Object.keys(j.body).map(Number).filter(n=>n<=start).sort((a,b)=>b-a)[0];
  const baseline=goal?.baseline??j.body[latest]??{weight:profile?.weight,fat:profile?.bodyFat,waist:profile?.waist,muscle:undefined};
  const target=goal?.target??{weight:profile?.targetWeight,muscle:undefined,fat:undefined,waist:undefined};
  const fields={weight:t("home.analysis.weight")+" (kg)",muscle:t("home.analysis.smm")+" (kg)",fat:t("home.analysis.bodyFat")+" (%)",waist:t("home.analysis.waist")+" (cm)"};
  const keys=Object.keys(fields) as (keyof Body)[];
  return <Card><CardHeader>
    <CardTitle className={heading}>{second?"2":"1"}/{editing?2:6} · {second?tr("Chỉ số cơ thể","Body metrics","体組成"):tr("Mục tiêu tổng thể","Overall goal","総合目標")}</CardTitle>
    <Progress value={100*(second?2:1)/(editing?2:6)}/>
    <CardDescription>{tr("Mục tiêu → Chỉ số","Goal → Metrics","目標 → 測定")}{!editing&&tr(" → Lịch tập → Dinh dưỡng → Thói quen → Xác nhận"," → Training → Nutrition → Habits → Review"," → 運動 → 栄養 → 習慣 → 確認")}</CardDescription>
  </CardHeader><CardContent>
    <form className="space-y-4" onSubmit={e=>{
      e.preventDefault();
      const f=new FormData(e.currentTarget);
      const read=(prefix:string)=>Object.fromEntries(keys.map(k=>[k,Number(f.get(prefix+k))])) as Body;
      const next={name:String(f.get("name")).trim(),start:parse(String(f.get("start"))),end:parse(String(f.get("end"))),baseline:read("before"),target:read("after")};
      if(!next.name||next.start>next.end||phases.some(p=>p.start<next.start||p.end>next.end)){
        setSecond(false);setError(tr("Kiểm tra tên và thời gian bao gồm các giai đoạn.","Check name and dates covering the phases.","名前と期間を確認"));return;
      }
      if(!second){setSecond(true);setError("");return}
      if(!keys.some(k=>next.target[k]) || keys.some(k=>!!next.target[k]&&!next.baseline[k])){
        setError(tr("Kiểm tra ngày và nhập ít nhất một cặp chỉ số đầu – đích.","Check dates and enter matching start and target values.","期間と開始値・目標値を確認してください"));return;
      }
      submit(next)
    }}>
      <fieldset hidden={second} className="space-y-4">
      <Field>{tr("Tên mục tiêu","Goal name","目標名")}<Input name="name" defaultValue={goal?.name??profile?.goal?.replaceAll("_"," ")} required/></Field>
      <Field>{tr("Bắt đầu","Start","開始")}<DatePicker name="start" defaultValue={iso(start)} required/></Field>
      <Field>{tr("Kết thúc","End","終了")}<DatePicker name="end" defaultValue={iso(goal?.end??Math.max(start+83*day,phases.at(-1)?.end??0))} required/></Field>
      </fieldset>
      <fieldset hidden={!second} disabled={!second} className="space-y-4">
      {keys.map(k=><fieldset key={k} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><CardTitle className={heading}>{fields[k]}</CardTitle>
        <Field>{tr("Ban đầu","Baseline","開始値")}<Input type="number" min="0" step="any" max={k==="fat"?100:undefined} name={"before"+k} defaultValue={baseline[k]||""}/></Field>
        <Field>{tr("Mục tiêu","Target","目標値")}<Input type="number" min="0" step="any" max={k==="fat"?100:undefined} name={"after"+k} defaultValue={target[k]||""}/></Field>
      </fieldset>)}
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="ghost" onClick={cancel}>{tr("Hủy","Cancel","キャンセル")}</Button>
        {second&&<Button type="button" variant="outline" onClick={()=>setSecond(false)}>{tr("Quay lại","Back","戻る")}</Button>}
        <Button type="submit">{editing&&second?tr("Lưu","Save","保存"):tr("Tiếp tục","Next","次へ")}</Button>
      </div>
    </form>
  </CardContent></Card>;
}

export function TargetsEditor({value,set,kind,start}:{value:Targets;set:(plan:Targets)=>void;kind:"nutrition"|"habits";start:number}){
  const {tr,locale}=useClasses();
  const {t}=useTranslation();
  const [custom,name]=useState("");
  if(kind==="nutrition")return <>{(["training","rest"] as const).map(type=>
    <Card key={type} size="sm"><CardHeader>
      <CardTitle className={heading}>{type==="training"?tr("Ngày tập","Training days","運動日"):tr("Ngày nghỉ","Rest days","休養日")} · {energy(value[type])} kcal</CardTitle>
      {type==="rest" && <Button type="button" variant="outline" onClick={()=>set({...value,rest:{...value.training}})}>{tr("Dùng mức ngày tập","Copy training targets","運動日からコピー")}</Button>}
    </CardHeader><CardContent className="space-y-4">
      {nutrients.map(k=><Field key={k}>{t("home.daily."+k)} (g)
        <Input type="number" min="0" step="any" value={value[type][k]||""} onChange={e=>{if(e.target.validity.valid)set({...value,[type]:{...value[type],[k]:Number(e.target.value)}})}}/>
      </Field>)}
    </CardContent></Card>)}</>;
  const week=[0,1,2,3,4,5,6];
  return <>
    {Object.entries(value.habits).map(([key,n])=>{
      const active=value.schedule?.[key]??week;
      return <fieldset key={key} className="space-y-2">
        <Field>{Object.hasOwn(units,key)?t("home.daily."+key):key} {Object.hasOwn(units,key)?units[key]:""}
          <Input type="number" min="0" step={key==="steps"?1:"any"} max={key==="sleep"?24:undefined} value={n||""} onChange={e=>{if(e.target.validity.valid)set({...value,habits:{...value.habits,[key]:Number(e.target.value)}})}}/>
        </Field>
        <div className="flex flex-wrap items-center gap-2">{week.map(i=><Button key={i} type="button" size="sm" aria-pressed={active.includes(i)} variant={active.includes(i)?"secondary":"outline"}
          onClick={()=>set({...value,schedule:{...value.schedule,[key]:active.includes(i)?active.filter(x=>x!==i):[...active,i]}})}>
          {new Date(start+i*day).toLocaleDateString(locale,{weekday:"short",timeZone:"Asia/Ho_Chi_Minh"})}
        </Button>)}</div>
      </fieldset>
    })}
    <Field>{tr("Thói quen khác (số lần)","Custom habit (count)","習慣を追加（回数）")}<Input value={custom} onChange={e=>name(e.target.value)}/></Field>
    <Button type="button" variant="outline" disabled={!custom.trim()||custom.trim() in value.habits} onClick={()=>{set({...value,habits:{...value.habits,[custom.trim()]:1}});name("")}}>+ {tr("Thêm","Add","追加")}</Button>
  </>;
}

export function PlanSummary({phase,kind}:{phase:Phase;kind?:"food"|"recovery"}){
  const {tr}=useClasses();
  const {t}=useTranslation();
  const plan=phase.targets;
  if(!plan)return null;
  return <Card size="sm"><CardHeader><CardTitle className={heading}>{[kind!=="recovery"&&t("home.daily.nutrition"),kind!=="food"&&t("home.daily.habits")].filter(Boolean).join(" · ")}</CardTitle></CardHeader>
    <CardContent>{kind!=="recovery"&&(["training","rest"] as const).map(type=><p key={type}>
      {type==="training"?tr("Ngày tập","Training days","運動日"):tr("Ngày nghỉ","Rest days","休養日")}: {energy(plan[type])} kcal · {nutrients.map(k=>t("home.daily."+k)+" "+plan[type][k]+"g").join(" · ")}
    </p>)}
    {kind!=="food"&&Object.entries(plan.habits).filter(([,v])=>v>0).map(([k,v])=><p key={k}>{Object.hasOwn(units,k)?t("home.daily."+k):k}: {v}{Object.hasOwn(units,k)?units[k]:""} · {plan.schedule?.[k]?.length??7}/7</p>)}
    </CardContent>
  </Card>;
}
