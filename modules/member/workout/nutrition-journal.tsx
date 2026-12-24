"use client";
import { useConfirmation } from "@/components/ui/form-feedback";

import {useRef,useState} from "react";
import {useTranslation} from "react-i18next";
import {Button} from "@/components/ui/button";
import {Card,CardContent,CardDescription,CardHeader,CardTitle} from "@/components/ui/card";
import {Input} from "@/components/ui/input";
import {Progress} from "@/components/ui/progress";
import {useClasses} from "../classes/hooks/use-classes";
import {Field} from "./fields";
import {EmptyArt} from "@/components/common/empty-art";
import {heading} from "./goal-charts";
import {iso,type Journal,type Meal} from "./model";
import {daily,energy,fraction,nutrients} from "./tracking";
import type {Save} from "./use-journal";

const blank={name:"",slot:"0",protein:"",carbs:"",fat:""};

export function NutritionJournal({j,d,save}:{j:Journal;d:number;save:Save}){
  const ask = useConfirmation();
  const {tr,locale}=useClasses();
  const {t}=useTranslation();
  const slots=[tr("Sáng","Breakfast","朝食"),tr("Trưa","Lunch","昼食"),tr("Tối","Dinner","夕食"),tr("Bữa phụ","Snack","間食"),tr("Trước tập","Pre-workout","運動前"),tr("Sau tập","Post-workout","運動後")];
  const {meals,macros,nutrition,training}=daily(j,d);
  const [draft,setDraft]=useState(blank);
  const form=useRef<HTMLFormElement>(null);
  const [editing,edit]=useState<number|null>(null);
  const meal={name:draft.name.trim(),slot:draft.slot,protein:Number(draft.protein),carbs:Number(draft.carbs),fat:Number(draft.fat)};
  const number=new Intl.NumberFormat(locale,{maximumFractionDigits:2});
  const logged=meals.length>0;
  function reset(){
    edit(null);
    setDraft(blank);
  }
  function persist(next:Meal[]){
    if(save({...j,meals:{...j.meals,[d]:next}},d))reset();
  }
  function metric(label:string,value:number,target:number|undefined,unit:string){
    const delta=target==null?null:Math.round((target-value)*100)/100;
    return <div key={label} className="space-y-2">
      <CardDescription>{label}</CardDescription>
      <strong>{logged?number.format(value):"—"}{target!=null?" / "+number.format(target):""} {unit}</strong>
      {logged&&target!=null&&target>0&&<Progress value={100*fraction(value,target)}/>}
      {logged&&delta!=null&&<CardDescription>{delta===0?tr("Đạt mục tiêu","On target","達成"):
        (delta>0?tr("Còn thiếu","Remaining","残り"):tr("Vượt","Over","超過"))+" "+number.format(Math.abs(delta))+" "+unit}</CardDescription>}
    </div>;
  }
  return <>
    <Card>
      <CardHeader>
        <CardTitle className={heading}>{iso(d)} · {t("home.daily.nutrition")}</CardTitle>
        <CardDescription>{!nutrition?tr("Chưa đặt mục tiêu","No target set","目標未設定"):training?tr("Ngày tập","Training day","運動日"):tr("Ngày nghỉ","Rest day","休養日")}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {metric(tr("Năng lượng","Energy","エネルギー"),energy(macros),nutrition&&energy(nutrition),"kcal")}
        {nutrients.map(k=>metric(t("home.daily."+k),macros[k],nutrition?.[k],"g"))}
      </CardContent>
    </Card>
    <Card>
      <CardHeader><CardTitle className={heading}>{editing==null?tr("Ghi bữa ăn","Log meal","食事を記録"):tr("Sửa món ăn","Edit food","食品を編集")}</CardTitle></CardHeader>
      <CardContent>
        <form ref={form} className="space-y-4" onSubmit={e=>{
          e.preventDefault();
          if(!meal.name||!Number.isFinite(energy(meal)))return;
          persist(editing==null?[...meals,meal]:meals.map((m,i)=>i===editing?meal:m));
        }}>
          <div className="flex flex-wrap items-center gap-2">{slots.map((name,i)=>
            <Button key={i} type="button" size="sm" aria-pressed={draft.slot===String(i)}
              variant={draft.slot===String(i)?"default":"outline"} onClick={()=>setDraft({...draft,slot:String(i)})}>{name}</Button>)}</div>
          <Field>{tr("Món ăn và khẩu phần","Food and portion","食品と量")}<Input required pattern=".*\S.*" value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></Field>
          <div className="grid gap-3 sm:grid-cols-3">{nutrients.map(k=>
            <Field key={k}>{t("home.daily."+k)} (g)<Input required type="number" min="0" step="any" value={draft[k]} onChange={e=>setDraft({...draft,[k]:e.target.value})}/></Field>)}</div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong aria-live="polite">{number.format(energy(meal))} kcal</strong>
            <div className="flex items-center gap-2">
              {editing!=null&&<Button type="button" variant="outline" onClick={reset}>{tr("Hủy","Cancel","キャンセル")}</Button>}
              <Button type="submit">{editing==null?tr("Thêm món","Add food","追加"):tr("Lưu thay đổi","Save changes","保存")}</Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
    {!logged&&<EmptyArt text={tr("Chưa có bữa ăn. Nhập món đầu tiên ở trên.","No meals yet. Add your first food above.","上のフォームから食事を追加してください。")}/>}
    {slots.map((label,slot)=>{
      const items=meals.map((m,i)=>({m,i})).filter(({m})=>Number(m.slot)===slot);
      if(!items.length)return null;
      return <Card key={slot} size="sm">
        <CardHeader><CardTitle className={heading}>{label} · {number.format(items.reduce((sum,{m})=>sum+energy(m),0))} kcal</CardTitle></CardHeader>
        {items.map(({m,i})=><CardContent key={i} className="flex flex-wrap items-center justify-between gap-2">
          <div><strong>{m.name} · {number.format(energy(m))} kcal</strong>
            <CardDescription>{nutrients.map(k=>t("home.daily."+k)+" "+number.format(m[k])+" g").join(" · ")}</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={editing!=null} onClick={async ()=>{
              if((draft.name||nutrients.some(k=>draft[k]))&&!await ask(tr("Bỏ nội dung đang nhập?","Discard unsaved input?","入力内容を破棄しますか？")))return;
              edit(i);
              setDraft({...m,protein:String(m.protein),carbs:String(m.carbs),fat:String(m.fat)});
              form.current?.scrollIntoView({block:"center"});
            }}>{tr("Sửa","Edit","編集")}</Button>
            <Button size="sm" variant="ghost" disabled={editing!=null} onClick={async ()=>{
              if(await ask(tr("Xóa món ăn?","Remove food?","削除しますか？")+" "+m.name))save({...j,meals:{...j.meals,[d]:meals.filter((_,index)=>index!==i)}},d);
            }}>{tr("Xóa","Remove","削除")}</Button>
          </div>
        </CardContent>)}
      </Card>;
    })}
  </>;
}
