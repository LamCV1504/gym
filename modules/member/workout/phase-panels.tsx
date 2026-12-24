"use client";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card,CardHeader,CardTitle,CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useClasses } from "../classes/hooks/use-classes";
import { day } from "../classes/schedule";
import { type Targets,type Phase } from "./model";
import { energy,nutrients,units } from "./tracking";
import {Field} from "./fields";
import {heading} from "./goal-charts";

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
