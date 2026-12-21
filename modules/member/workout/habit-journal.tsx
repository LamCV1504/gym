"use client";

import {useState} from "react";
import {useTranslation} from "react-i18next";
import {Moon,Droplets,Footprints,Activity,CheckCheck} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Card,CardContent,CardDescription,CardHeader,CardTitle} from "@/components/ui/card";
import {Input} from "@/components/ui/input";
import {Progress} from "@/components/ui/progress";
import {useClasses} from "../classes/hooks/use-classes";
import {Field} from "./fields";
import {heading} from "./goal-charts";
import {iso,type Journal} from "./model";
import {daily,fraction,units} from "./tracking";
import type {Save} from "./use-journal";

const presets=new Map([
  ["sleep",{icon:Moon,step:0.5}],
  ["water",{icon:Droplets,step:0.25}],
  ["steps",{icon:Footprints,step:500}],
  ["mobility",{icon:Activity,step:5}]
]);

export function HabitJournal({j,d,save}:{j:Journal;d:number;save:Save}){
  const {tr,locale}=useClasses();
  const {t}=useTranslation();
  const [changes,setChanges]=useState<Record<string,string>>({});
  const [saved,setSaved]=useState(false);
  const original=j.habits?.[d]??{};
  const values={...original};
  for(const [key,raw] of Object.entries(changes)){
    if(raw==="")delete values[key];
    else values[key]=Number(raw);
  }
  const {habits,habitScore}=daily({...j,habits:{[d]:values}},d);
  const keys=Array.from(new Set([...habits.map(h=>h.key),...Object.keys(units),...Object.keys(original)]));
  const recorded=habits.filter(h=>h.value!=null);
  const dirty=Object.keys(changes).length>0;
  const fmt=new Intl.NumberFormat(locale,{maximumFractionDigits:3});
  const missing=tr("Chưa ghi","Not logged","未記録");
  function change(key:string,raw:string){
    setChanges({...changes,[key]:raw});
    setSaved(false);
  }
  return <form className="space-y-4" onSubmit={e=>{
    e.preventDefault();
    if(!dirty)return;
    const next={...j.habits};
    if(Object.keys(values).length)next[d]=values;
    else delete next[d];
    if(save({...j,habits:next},d)){
      setChanges({});
      setSaved(true);
    }
  }}>
    <Card>
      <CardHeader>
        <CardTitle className={heading}>{iso(d)} · {tr("Thói quen & phục hồi","Habits & recovery","習慣・回復")}</CardTitle>
        <CardDescription>{habits.length?
          tr("Đã ghi","Logged","記録済み")+" "+recorded.length+"/"+habits.length+" · "+tr("Đạt mục tiêu","Targets met","達成")+" "+recorded.filter(h=>h.value>=h.target).length+"/"+habits.length+" · "+tr("Tuân thủ trên mục đã ghi","Adherence on logged items","記録項目の達成率")+" "+(habitScore==null?"—":Math.round(habitScore*100)+"%"):
          tr("Hôm nay không có lịch thói quen. Bạn vẫn có thể ghi nhật ký.","No scheduled habits. You can still log entries.","予定なし。記録は可能です。")}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        {keys.map(key=>{
          const {icon:Icon,step}=presets.get(key)??{icon:CheckCheck,step:1};
          const label=Object.hasOwn(units,key)?t("home.daily."+key):key;
          const unit=Object.hasOwn(units,key)?units[key]:"";
          const target=habits.find(h=>h.key===key)?.target;
          const value=values[key];
          const nextValue=Math.round(((value??0)+step)*1e6)/1e6;
          return <Card key={key} size="sm">
            <CardContent className="space-y-2">
              <Field><Icon size={16}/> {label} {unit}
                <Input type="number" min={0} max={key==="sleep"?24:undefined} step={key==="steps"?1:"any"}
                  placeholder={missing} value={Object.hasOwn(changes,key)?changes[key]:original[key]??""}
                  onChange={e=>change(key,e.target.value)}/>
              </Field>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" variant="secondary" disabled={key==="sleep"&&nextValue>24}
                  onClick={()=>change(key,String(nextValue))}>+{fmt.format(step)} {unit}</Button>
                {target!=null&&<Button type="button" size="sm" variant="outline" onClick={()=>change(key,String(target))}>
                  {tr("Mục tiêu","Target","目標")} · {fmt.format(target)} {unit}
                </Button>}
              </div>
              {target!=null&&value!=null&&<Progress value={100*fraction(value,target)}/>}
              <CardDescription>{target==null?tr("Ngoài kế hoạch · Không tính điểm","Unscheduled · Not scored","予定外・評価対象外"):
                value==null?missing:value>=target?tr("Đã đạt","Target met","達成"):tr("Còn thiếu","Remaining","残り")+" "+fmt.format(target-value)+" "+unit}</CardDescription>
            </CardContent>
          </Card>;
        })}
      </CardContent>
      <CardContent className="flex flex-wrap items-center justify-end gap-2">
        <CardDescription role="status">{dirty?tr("Chưa lưu","Unsaved","未保存"):saved?tr("Đã lưu","Saved","保存済み"):""}</CardDescription>
        {dirty&&<Button type="button" variant="outline" onClick={()=>setChanges({})}>{tr("Hoàn tác","Reset","元に戻す")}</Button>}
        <Button type="submit" disabled={!dirty}>{tr("Lưu thói quen","Save habits","習慣を保存")}</Button>
      </CardContent>
    </Card>
  </form>;
}
