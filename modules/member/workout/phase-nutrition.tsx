"use client";

import {useId} from "react";
import {useTranslation} from "react-i18next";
import {ArrowDownCircle,ArrowUpCircle,Beef,CalendarClock,CircleCheck,CircleDashed,Droplet,Flame,Wheat} from "lucide-react";
import {Bar,CartesianGrid,ComposedChart,Line,ResponsiveContainer,Tooltip,XAxis,YAxis} from "recharts";
import {Button} from "@/components/ui/button";
import {CardDescription} from "@/components/ui/card";
import {Badge} from "@/components/ui/badge";
import {Progress} from "@/components/ui/progress";
import {useClasses} from "../classes/hooks/use-classes";
import {days,iso,type Macros} from "./model";
import {average,daily,energy,fraction,macroEnergy,nutrients} from "./tracking";
import {PhaseCalendar,ProgressPanel,type PhaseProps} from "./phase-progress";

const colors={calories:"#f97316",protein:"#38bdf8",carbs:"#eab308",fat:"#a78bfa"};
const icons={calories:Flame,protein:Beef,carbs:Wheat,fat:Droplet};
const measure=(m:Macros,key:keyof typeof colors)=>key==="calories"?energy(m):m[key];

export function PhaseNutrition({j,phase,today,date,choose,openDay}:PhaseProps){
  const {tr,locale}=useClasses();
  const {t}=useTranslation();
  const id=useId();
  const number=new Intl.NumberFormat(locale,{maximumFractionDigits:1});
  const selected=Math.max(phase.start,Math.min(date,phase.end));
  const rows=days(phase.start,phase.end).map(d=>{
    const record=daily(j,d);
    const logged=d<=today&&record.meals.length>0;
    return {d,record,logged,actual:logged?energy(record.macros):null,target:record.nutrition?energy(record.nutrition):null};
  });
  const r=daily(j,selected);
  const recorded=selected<=today&&r.meals.length>0;
  const missing=tr("Chưa ghi nhận","Not logged","未記録");
  const upcoming=tr("Sắp tới","Upcoming","予定");
  const targetLabel=tr("Kế hoạch","Target","目標");
  const slots=[tr("Sáng","Breakfast","朝食"),tr("Trưa","Lunch","昼食"),tr("Tối","Dinner","夕食"),tr("Bữa phụ","Snack","間食"),tr("Trước tập","Pre-workout","運動前"),tr("Sau tập","Post-workout","運動後")];
  const dayType=(training:boolean)=>training?tr("Ngày tập","Training day","運動日"):tr("Ngày nghỉ","Rest day","休養日");
  const onTarget=tr("Đạt mục tiêu","On target","達成");
  const unset=tr("Chưa đặt mục tiêu","No target","目標なし");
  const difference=(delta:number,unit:string)=>Math.abs(delta)<0.05?onTarget:
    (delta>0?tr("Vượt","Over","超過"):tr("Còn thiếu","Remaining","残り"))+" "+number.format(Math.abs(delta))+" "+unit;
  const detail={
    title:<>{iso(selected)} · {dayType(r.training)}</>,
    action:selected<=today&&<Button onClick={()=>openDay(selected)}>{tr("Mở nhật ký dinh dưỡng","Open nutrition journal","食事記録を開く")} →</Button>,
    body:<>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="secondary">{recorded?number.format(energy(r.macros))+" kcal":selected>today?upcoming:missing}</Badge>
        </div>
        <CardDescription>{targetLabel}: {r.nutrition?number.format(energy(r.nutrition))+" kcal":unset}</CardDescription>
        {recorded&&r.nutrition&&<p>{difference(energy(r.macros)-energy(r.nutrition),"kcal")}</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">{nutrients.map(k=>{
        const target=r.nutrition?.[k],actual=r.macros[k];
        return <div key={k} className="space-y-2">
          <CardDescription>{t("home.daily."+k)}</CardDescription>
          <strong>{recorded?number.format(actual):"—"} / {target??"—"} g</strong>
          {recorded&&target!=null&&target>0&&<>
            <Progress value={100*fraction(actual,target)}/>
            <CardDescription>{actual===target?tr("Đạt mục tiêu","On target","達成"):t(actual>target?"home.daily.over":"home.daily.left",{amount:number.format(Math.abs(target-actual))})}</CardDescription>
          </>}
        </div>;
      })}</div>
      {recorded&&r.meals.map((m,i)=><div key={i} className="flex flex-wrap items-center justify-between gap-2">
        <div><CardDescription>{slots[Number(m.slot)]}</CardDescription><strong>{m.name}</strong></div>
        <span>{number.format(energy(m))} kcal</span>
      </div>)}
    </>
  };
  const withTarget=rows.filter(row=>row.logged&&row.target!=null);
  const logged=withTarget.length?withTarget:rows.filter(row=>row.logged);
  const indicators=(["calories",...nutrients] as const).map(key=>{
    const value=average(logged.map(({record})=>measure(record.macros,key)));
    const target=average(logged.flatMap(({record})=>record.nutrition?[measure(record.nutrition,key)]:[]));
    const unit=key==="calories"?"kcal":"g";
    return {key,unit,value,target,label:key==="calories"?tr("Năng lượng","Calories","エネルギー"):t("home.daily."+key),
      color:colors[key],icon:icons[key],note:value==null?missing:target==null?unset:difference(value-target,unit)};
  });
  const items=rows.map(({d,actual,target})=>{
    const ratio=actual!=null&&target?actual/target:null;
    const [status,icon,color]=d>today?[upcoming,CalendarClock,"#94a3b8"] as const:
      actual==null?[missing,CircleDashed,"#94a3b8"] as const:
      ratio==null?[unset,CircleDashed,"#94a3b8"] as const:
      ratio<0.95?[tr("Dưới mục tiêu","Below target","不足"),ArrowDownCircle,"#eab308"] as const:
      ratio>1.05?[tr("Vượt mục tiêu","Over target","超過"),ArrowUpCircle,"#f97316"] as const:
      [onTarget,CircleCheck,"#10b981"] as const;
    const kcal=actual==null?"—":number.format(actual)+" kcal";
    const percent=ratio==null?"—":Math.round(ratio*100)+"%";
    const delta=actual!=null&&target!=null?actual-target:null;
    return {d,status,icon,color,shade:ratio==null?0:9,rings:actual==null?[]:[{color,value:ratio}],
      center:<><strong className="text-sm">{kcal}</strong>{percent}</>,
      footer:delta==null?null:(delta>0?"+":"")+number.format(delta)+" kcal",description:kcal+" · "+percent};
  });
  return <>
    <ProgressPanel title={tr("Tiến độ dinh dưỡng","Nutrition progress","栄養の推移")} indicators={indicators} defaultKey="calories">
      {active=>{
        const macro=nutrients.find(k=>k===active);
        const keys=macro?[macro]:nutrients;
        const unit=macro?"g":"kcal";
        const data=rows.map(({d,record,logged,actual,target},i)=>{
          const total=macro?(logged?record.macros[macro]:null):actual;
          const goal=macro?record.nutrition?.[macro]??null:target;
          const values=macro?record.macros:macroEnergy(record.macros);
          const excess=total!=null&&goal!=null?Math.max(0,total-goal):null;
          let remaining=goal??Infinity;
          const bars:Record<string,number|null>={};
          for(const k of keys){
            bars[k]=logged?Math.min(remaining,values[k]):null;
            remaining=Math.max(0,remaining-values[k]);
          }
          return {...bars,day:i+1,d,total,goal,excess,record};
        });
        return <ResponsiveContainer width="100%" height={310}>
            <ComposedChart data={data} margin={{top:10,right:10}} className="text-xs">
              <defs>{keys.map(k=><linearGradient key={k} id={id+k} x1="0" x2="0" y1="0" y2="1">
                <stop stopColor={colors[k]}/><stop offset="1" stopColor={colors[k]} stopOpacity=".55"/>
              </linearGradient>)}</defs>
              <CartesianGrid vertical={false} stroke="var(--border)"/>
              <XAxis dataKey="day" tickLine={false} minTickGap={10}/>
              <YAxis width={44} axisLine={false} tickLine={false}/>
              <Tooltip filterNull={false} cursor={{fill:"var(--muted)",opacity:0.35}} content={({active,label})=>{
                const row=data[Number(label)-1];
                return active&&row?<div className="space-y-1 rounded-xl bg-popover p-3 text-popover-foreground shadow-lg">
                  <strong>{iso(row.d)} · {dayType(row.record.training)}</strong>
                  <p>{row.total==null?(row.d>today?upcoming:missing):number.format(row.total)+" "+unit}</p>
                  <p>{targetLabel}: {row.goal==null?"—":number.format(row.goal)+" "+unit}</p>
                  {row.total!=null&&row.goal!=null&&<p>{difference(row.total-row.goal,unit)}</p>}
                  {!macro&&row.total!=null&&nutrients.map(k=><p key={k}>{t("home.daily."+k)} · {number.format(row.record.macros[k])} g</p>)}
                </div>:null;
              }}/>
              {keys.map(k=><Bar key={k} dataKey={k} stackId="food" fill={`url(#${id+k})`} maxBarSize={30} isAnimationActive={false}/>)}
              <Bar dataKey="excess" stackId="food" fill="#fb923c" fillOpacity={0.75} maxBarSize={30} isAnimationActive={false}/>
              <Line dataKey="goal" type="step" stroke="var(--foreground)" strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false}/>
            </ComposedChart>
          </ResponsiveContainer>;
      }}
    </ProgressPanel>
    <PhaseCalendar title={tr("Lịch dinh dưỡng","Nutrition calendar","栄養カレンダー")}
      help={tr("Năng lượng nạp vào / mục tiêu từng ngày. Từ 95–105% được đánh dấu đạt mục tiêu.","Intake divided by the daily target. 95–105% counts as on target.","摂取量がその日の目標の95～105%なら達成です。")}
      {...{items,detail,selected,choose,today}}/>
  </>;
}
