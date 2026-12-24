"use client";

import {useId} from "react";
import {useTranslation} from "react-i18next";
import {phaseWeek,PhaseWeekHeader} from "./phase-week";
import {Area,CartesianGrid,ComposedChart,Line,ResponsiveContainer,Tooltip,XAxis,YAxis} from "recharts";
import {Button} from "@/components/ui/button";
import {Card,CardContent,CardDescription,CardHeader,CardTitle} from "@/components/ui/card";
import {Badge} from "@/components/ui/badge";
import {Progress} from "@/components/ui/progress";
import {format} from "../classes/schedule";
import {useClasses} from "../classes/hooks/use-classes";
import {days,iso,type Journal,type Phase} from "./model";
import {average,daily,energy,fraction,nutrients} from "./tracking";
import {heading} from "./goal-charts";
import {EmptyArt} from "@/components/common/empty-art";

const colors={protein:"#38bdf8",carbs:"#eab308",fat:"#a78bfa"};
const factors={protein:4,carbs:4,fat:9};

export function PhaseNutrition({j,phase,today,date,choose,openDay}:{
  j:Journal;phase:Phase;today:number;date:number;choose:(d:number)=>void;openDay:(d:number)=>void
}){
  const {tr,locale}=useClasses();
  const {t}=useTranslation();
  const id=useId().replaceAll(":","");
  const number=new Intl.NumberFormat(locale,{maximumFractionDigits:1});
  const {selected,start,end}=phaseWeek(phase,date);
  const rows=days(start,end).map(d=>{
    const r=daily(j,d);
    const recorded=d<=today&&r.meals.length>0;
    return {d,date:iso(d),recorded,training:r.training,score:recorded?r.macroScore:null,
      target:r.nutrition?energy(r.nutrition):null,
      actual:recorded?energy(r.macros):null,
      ...Object.fromEntries(nutrients.map(k=>[k,recorded?r.macros[k]*factors[k]:null]))};
  });
  const logged=rows.filter(r=>r.recorded);
  const due=rows.filter(r=>r.d<=today);
  const mean=average(logged.map(r=>r.actual!));
  const adherence=average(logged.flatMap(r=>r.score==null?[]:[r.score]));
  const r=daily(j,selected);
  const recorded=selected<=today&&r.meals.length>0;
  const missing=tr("Chưa ghi nhận","Not logged","未記録");
  const upcoming=tr("Sắp tới","Upcoming","予定");
  const targetLabel=tr("Kế hoạch","Target","目標");
  const slots=[tr("Sáng","Breakfast","朝食"),tr("Trưa","Lunch","昼食"),tr("Tối","Dinner","夕食"),tr("Bữa phụ","Snack","間食"),tr("Trước tập","Pre-workout","運動前"),tr("Sau tập","Post-workout","運動後")];
  const dayType=(training:boolean)=>training?tr("Ngày tập","Training day","運動日"):tr("Ngày nghỉ","Rest day","休養日");
  return <>
    <Card>
      <PhaseWeekHeader {...{phase,date,today,choose}}/>
      <CardContent className="grid gap-3 sm:grid-cols-3">
        <div><CardDescription>{tr("Ngày đã ghi","Days logged","記録日数")}</CardDescription><strong>{due.length?logged.length+"/"+due.length:"—"}</strong></div>
        <div><CardDescription>{tr("Trung bình ngày đã ghi","Avg. per logged day","記録日の平均")}</CardDescription><strong>{mean==null?"—":number.format(mean)+" kcal"}</strong></div>
        <div><CardDescription>{tr("Tuân thủ macro","Macro adherence","栄養達成率")}</CardDescription><strong>{adherence==null?"—":Math.round(adherence*100)+"%"}</strong></div>
      </CardContent>
      <CardContent>
        {logged.length||rows.some(x=>x.target!=null)?<>
          <ResponsiveContainer width="100%" height={220}>
            <ComposedChart data={rows} margin={{top:8,right:20,bottom:4,left:8}}>
              <defs>{nutrients.map(k=><linearGradient key={k} id={id+k} x1="0" y1="0" x2="0" y2="1">
                <stop stopColor={colors[k]} stopOpacity={0.65}/><stop offset="1" stopColor={colors[k]} stopOpacity={0.18}/>
              </linearGradient>)}</defs>
              <CartesianGrid vertical={false} strokeOpacity={0.15}/>
              <XAxis dataKey="date" tickFormatter={v=>v.slice(5)} fontSize={10}/>
              <YAxis width={44} fontSize={10}/>
              <Tooltip filterNull={false} content={({active,payload})=>{
                const row=payload?.[0]?.payload as typeof rows[number]|undefined;
                return active&&row?<Card size="sm"><CardContent>
                  <strong>{row.date} · {dayType(row.training)}</strong>
                  <p>{row.actual==null?(row.d>today?upcoming:missing):number.format(row.actual)+" kcal"}</p>
                  <p>{targetLabel}: {row.target==null?"—":number.format(row.target)+" kcal"}</p>
                </CardContent></Card>:null;
              }}/>
              {nutrients.map(k=><Area key={k} dataKey={k} stackId="energy" stroke={colors[k]} fill={"url(#"+id+k+")"} dot={{r:2}}/>)}
              <Line dataKey="target" type="stepAfter" stroke="currentColor" strokeDasharray="5 4" dot={{r:2}}/>
            </ComposedChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
            {nutrients.map(k=><span key={k} className="flex items-center gap-1"><svg width="10" height="10" aria-hidden="true"><circle cx="5" cy="5" r="4" fill={colors[k]}/></svg>{t("home.daily."+k)}</span>)}
            <span>┄ {targetLabel} (kcal)</span>
          </div>
        </>:<EmptyArt text={missing}/>}
      </CardContent>
      <CardContent className="grid grid-cols-7 gap-1">{rows.map(x=>
        <Button key={x.d} variant={x.d===selected?"default":"outline"} className="h-auto flex-col px-1 py-2"
          title={x.date+" · "+dayType(x.training)} aria-pressed={x.d===selected} onClick={()=>choose(x.d)}>
          <span className="hidden sm:block">{format(x.d,locale,{weekday:"short"})}</span> {x.date.slice(8)}
          <small className="hidden sm:block">{x.actual==null?"—":number.format(x.actual)}</small>
        </Button>)}</CardContent>
    </Card>
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className={heading}>{iso(selected)} · {dayType(r.training)}</CardTitle>
          <Badge variant="secondary">{recorded?number.format(energy(r.macros))+" kcal":selected>today?upcoming:missing}</Badge>
        </div>
        <CardDescription>{targetLabel}: {r.nutrition?number.format(energy(r.nutrition))+" kcal":tr("Chưa thiết lập","Not set","未設定")}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-3">{nutrients.map(k=>{
        const target=r.nutrition?.[k],actual=r.macros[k];
        return <div key={k} className="space-y-2">
          <CardDescription>{t("home.daily."+k)}</CardDescription>
          <strong>{recorded?number.format(actual):"—"} / {target??"—"} g</strong>
          {recorded&&target!=null&&target>0&&<>
            <Progress value={100*fraction(actual,target)}/>
            <CardDescription>{actual===target?tr("Đạt mục tiêu","On target","達成"):t(actual>target?"home.daily.over":"home.daily.left",{amount:number.format(Math.abs(target-actual))})}</CardDescription>
          </>}
        </div>;
      })}</CardContent>
      {recorded&&r.meals.map((m,i)=><CardContent key={i} className="flex flex-wrap items-center justify-between gap-2">
        <div><CardDescription>{slots[Number(m.slot)]}</CardDescription><strong>{m.name}</strong></div>
        <span>{number.format(energy(m))} kcal</span>
      </CardContent>)}
      {selected<=today&&<CardContent className="flex justify-end"><Button onClick={()=>openDay(selected)}>{tr("Mở nhật ký dinh dưỡng","Open nutrition journal","食事記録を開く")} →</Button></CardContent>}
    </Card>
  </>;
}
