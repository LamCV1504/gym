"use client";

import {useId} from "react";
import {useTranslation} from "react-i18next";
import {Activity,CalendarClock,CheckCheck,CircleDashed,Droplets,Footprints,Moon} from "lucide-react";
import {Area,CartesianGrid,ComposedChart,Line,ResponsiveContainer,Tooltip,XAxis,YAxis} from "recharts";
import {Button} from "@/components/ui/button";
import {CardDescription} from "@/components/ui/card";
import {Progress} from "@/components/ui/progress";
import {useClasses} from "../classes/hooks/use-classes";
import {days,iso} from "./model";
import {daily,average,fraction,units} from "./tracking";
import {PhaseCalendar,ProgressPanel,type PhaseProps} from "./phase-progress";
import {EmptyArt} from "@/components/common/empty-art";

const styles=new Map([
  ["sleep",{icon:Moon,color:"#a78bfa"}],
  ["steps",{icon:Footprints,color:"#f97316"}],
  ["water",{icon:Droplets,color:"#38bdf8"}],
  ["mobility",{icon:Activity,color:"#10b981"}]
]);

export function PhaseHabits({j,phase,date,today,choose,openDay}:PhaseProps){
  const {tr,locale}=useClasses();
  const {t}=useTranslation();
  const id=useId();
  const selected=Math.max(phase.start,Math.min(date,phase.end));
  const rows=days(phase.start,phase.end).map(d=>({d,...daily(j,d)}));
  const due=rows.filter(r=>r.d<=today);
  const available=new Set(rows.flatMap(row=>row.habits.map(h=>h.key)));
  const keys=[...new Set([...styles.keys(),...available])].filter(key=>available.has(key));
  const current=rows.find(r=>r.d===selected)!;
  const label=(key:string)=>Object.hasOwn(units,key)?t("home.daily."+key):key;
  const number=new Intl.NumberFormat(locale,{maximumFractionDigits:2});
  const missing=tr("Chưa ghi","Not logged","未記録");
  const future=tr("Sắp tới","Upcoming","予定");
  const off=tr("Không có lịch","Not scheduled","予定なし");
  const met=tr("Đạt mục tiêu","Target met","達成");
  const empty=tr("Chưa có kế hoạch thói quen","No habit plan","習慣の計画なし");
  const detail={
    title:<>{iso(selected)} · {tr("Thói quen & phục hồi","Habits & recovery","習慣・回復")}</>,
    action:selected<=today&&<Button onClick={()=>openDay(selected)}>{tr("Mở nhật ký thói quen","Open habits journal","習慣記録を開く")} →</Button>,
    body:<>
      <div className="grid gap-3 sm:grid-cols-2">
        {!current.habits.length&&<CardDescription>{current.targets?off:empty}</CardDescription>}
        {current.habits.map(({key,value,target,unit})=>{
          const recorded=selected<=today&&value!=null;
          return <div key={key} className="space-y-2">
            <CardDescription>{label(key)}</CardDescription>
            <strong>{recorded?number.format(value):"—"} / {number.format(target)} {unit}</strong>
            {recorded&&<Progress value={100*fraction(value,target)}/>}
            <CardDescription>{selected>today?future:!recorded?missing:value>=target?met:
              tr("Còn thiếu","Remaining","残り")+" "+number.format(target-value)+" "+unit}</CardDescription>
          </div>;
        })}
      </div>
    </>
  };
  const indicators=keys.map((key,i)=>{
    const planned=due.flatMap(row=>row.habits.filter(h=>h.key===key));
    const logged=planned.filter(h=>h.value!=null);
    const hits=logged.filter(h=>h.value!>=h.target).length;
    const style=styles.get(key)??{icon:Activity,color:`hsl(${i*137.5%360} 70% 55%)`};
    return {key,label:label(key),...style,value:average(logged.map(h=>h.value!)),target:average(logged.map(h=>h.target)),
      unit:units[key]??"",note:tr("Ngày đạt","Days met","達成日")+" · "+hits+"/"+planned.length};
  });
  const items=rows.map(row=>{
    const scheduled=indicators.filter(item=>row.habits.some(h=>h.key===item.key));
    const upcoming=row.d>today;
    const logged=!upcoming&&row.habits.some(h=>h.value!=null);
    const count=row.habits.filter(h=>h.value!=null&&h.value>=h.target).length;
    const score=logged?row.habitScore:null;
    const status=!scheduled.length?off:upcoming?future:!logged?missing:count+"/"+scheduled.length;
    const color=score==null?"#94a3b8":score>=0.9?"#10b981":score>=0.6?"#eab308":"#f97316";
    const rings=scheduled.map(item=>{
      const h=row.habits.find(h=>h.key===item.key)!;
      return {color:item.color,value:h.value==null?null:fraction(h.value,h.target)};
    });
    const percent=score==null?"—":Math.round(score*100)+"%";
    return {d:row.d,status,icon:logged?CheckCheck:upcoming?CalendarClock:CircleDashed,color,shade:score==null?0:5+score*7,
      rings:logged?rings:[],center:<strong className="text-xs">{percent}</strong>,description:percent,
      footer:logged?<>{scheduled.map(({key,icon:Icon,color,label},i)=>
        <span key={key} title={label}><Icon className="size-3.5" color={color} opacity={rings[i].value===1?1:0.5}/></span>)}</>:null};
  });
  return <>
    <ProgressPanel title={tr("Tiến độ phục hồi","Recovery progress","回復の推移")} indicators={indicators} defaultKey="all">
      {active=>{
        if(!indicators.length)return <EmptyArt text={empty}/>;
        const single=indicators.find(item=>item.key===active);
        const shown=single?[single]:indicators;
        const unit=single?single.unit:"%";
        const data=rows.map((row,i)=>{
          const values:Record<string,number|null>={};
          shown.forEach(({key},n)=>{
            const h=row.habits.find(h=>h.key===key);
            values["habit"+n]=row.d>today||h?.value==null?null:single?h.value:Math.round(100*h.value/h.target);
          });
          const goal=single?row.habits.find(h=>h.key===single.key)?.target??null:100;
          return {...values,day:i+1,d:row.d,goal};
        });
        return <ResponsiveContainer width="100%" height={310}>
            <ComposedChart data={data} margin={{top:10,right:10}} className="text-xs">
              <defs>{shown.map(({color,key},i)=><linearGradient key={key} id={id+i} x1="0" x2="0" y1="0" y2="1">
                <stop stopColor={color} stopOpacity=".36"/><stop offset="1" stopColor={color} stopOpacity="0"/>
              </linearGradient>)}</defs>
              <CartesianGrid vertical={false} stroke="var(--border)"/>
              <XAxis dataKey="day" tickLine={false} minTickGap={10}/>
              <YAxis width={52} axisLine={false} tickLine={false} unit={single?"":"%"}/>
              <Tooltip labelFormatter={v=>data[Number(v)-1]?iso(data[Number(v)-1].d):""} contentStyle={{background:"var(--card)",borderRadius:12}}/>
              {shown.map(({key,label,color},i)=><Area key={key} name={label} unit={unit} dataKey={"habit"+i}
                type="monotone" fill={`url(#${id+i})`} fillOpacity={1} strokeWidth={2} stroke={color} dot={{r:2}} isAnimationActive={false}/>)}
              <Line dataKey="goal" name={tr("Mục tiêu","Target","目標")} unit={unit} type="step" stroke="var(--foreground)" strokeDasharray="5 4" strokeWidth={2} dot={false} isAnimationActive={false}/>
            </ComposedChart>
          </ResponsiveContainer>;
      }}
    </ProgressPanel>
    <PhaseCalendar title={tr("Lịch thói quen & phục hồi","Habits & recovery calendar","習慣と回復カレンダー")}
      help={tr("Điểm là trung bình các thói quen có lịch, mỗi mục tối đa 100%. Mục chưa ghi tính 0 khi đã ghi một phần. Góc phải là số mục đạt / có lịch.","Average of scheduled habits, capped at 100% each. Missing entries count as zero on partially logged days. The corner shows targets met / scheduled.","予定した習慣の平均達成率です。各項目は最大100%、一部記録日の未記録項目は0%。右上は達成数 / 予定数です。")}
      {...{items,detail,selected,choose,today}}/>
  </>;
}
