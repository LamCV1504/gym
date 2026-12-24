"use client";

import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Card,CardContent,CardDescription,CardHeader,CardTitle} from "@/components/ui/card";
import {useClasses} from "../classes/hooks/use-classes";
import {heading} from "./goal-charts";
import {EmptyArt} from "@/components/common/empty-art";
import {iso,type Journal} from "./model";

// Both measurements and photos supply ascending ISO dates.
export function useComparison(dates:string[]){
  const {tr}=useClasses();
  const [from,setFrom]=useState("");
  const [to,setTo]=useState("");
  const first=dates.includes(from)&&from!==dates.at(-1)?from:dates[0];
  const last=dates.includes(to)&&to>first?to:dates.at(-1);
  const controls=dates.length>2&&<div className="space-y-2">
    {[tr("Từ","From","開始"),tr("Đến","To","終了")].map((label,i)=>
      <div key={label} role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
        <CardDescription>{label}</CardDescription>
        {dates.map(d=><Button key={d} size="sm" disabled={i?d<=first:d===dates.at(-1)}
          aria-pressed={d===(i?last:first)} variant={d===(i?last:first)?"default":"outline"}
          onClick={()=>i?setTo(d):setFrom(d)}>{d}</Button>)}
      </div>)}
  </div>;
  return {first,last,controls};
}

export function PhaseBody({body,dates}:{body:Journal["body"];dates:number[]}){
  const {tr,locale}=useClasses();
  const {first,last,controls}=useComparison(dates.map(d=>iso(d)));
  const start=body[dates.find(d=>iso(d)===first)??-1];
  const end=body[dates.find(d=>iso(d)===last)??-1];
  const number=new Intl.NumberFormat(locale,{maximumFractionDigits:2,signDisplay:"exceptZero"});
  const metrics=[
    ["weight",tr("Cân nặng","Weight","体重"),"kg"],
    ["fat",tr("Mỡ cơ thể","Body fat","体脂肪"),"%"],
    ["muscle",tr("Khối lượng cơ","Muscle mass","筋肉量"),"kg"],
    ["waist",tr("Vòng eo","Waist","腹囲"),"cm"]
  ] as const;
  return <Card>
    <CardHeader>
      <CardTitle className={heading}>{tr("Biến động chỉ số","Measurement changes","測定値の変化")}</CardTitle>
      {start&&<CardDescription>{first}{first!==last?" → "+last:" · "+tr("Cần thêm một lần đo để so sánh","Add another measurement to compare","比較にはもう一度測定してください")}</CardDescription>}
      {controls}
    </CardHeader>
    {start&&end?<CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {metrics.map(([key,label,unit])=>{
        const a=start[key],b=end[key];
        return <div key={key} className="space-y-2">
          <CardDescription>{label}</CardDescription>
          <strong>{first!==last&&(a??"—")+" → "}{b??"—"} {unit}</strong>
          {first!==last&&a!=null&&b!=null&&<CardDescription>{number.format(b-a)} {key==="fat"?tr("điểm %","pp","ポイント"):unit}</CardDescription>}
        </div>;
      })}
    </CardContent>:<CardContent><EmptyArt text={tr("Chưa có số đo trong giai đoạn này","No measurements this phase","この期間の測定なし")}/></CardContent>}
  </Card>;
}
