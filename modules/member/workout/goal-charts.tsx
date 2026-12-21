"use client";
import {useId} from "react";
import {useTranslation} from "react-i18next";
import {Bar,BarChart,AreaChart,Area,CartesianGrid,PolarGrid,PolarAngleAxis,PolarRadiusAxis,RadarChart,Radar,ResponsiveContainer,Tooltip,XAxis,YAxis} from "recharts";
import {Card,CardContent,CardDescription,CardHeader,CardTitle} from "@/components/ui/card";
import {Hint} from "@/components/ui/tooltip";
import {day} from "../classes/schedule";
import {useProfileStore} from "../profile/hooks/useProfile";
import {useClasses} from "../classes/hooks/use-classes";
import {iso,type Goal,type Journal,type Body} from "./model";
type PhaseScore={name:string;upcoming:boolean;training:number|null;nutrition:number|null;recovery:number|null};

export const heading="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/75";
const colors=["#fb923c","#2dd4bf","#a78bfa","#38bdf8","#facc15"];

function Donut({label,value,rings,detail}:{
  label:string;value:number|null;rings:(number|null)[];detail:string
}){
  const score=value==null?"—":Math.round(value)+"%";
  const width=rings.length===1?8:4;
  return <Hint text={detail}>
    <div tabIndex={0} role="img" aria-label={label+": "+score+" · "+detail} className="flex flex-col items-center gap-1">
      <svg width="100%" height="196" viewBox="0 0 100 100" aria-hidden="true">
        {rings.map((ratio,i)=>{
          const r=45-i*6;
          return <g key={i} fill="none" stroke={colors[rings.length===1?0:i+1]} strokeWidth={width}>
            <circle cx="50" cy="50" r={r} opacity=".16"/>
            {ratio!=null&&ratio>0&&<circle cx="50" cy="50" r={r} transform="rotate(-90 50 50)" pathLength={100}
              strokeDasharray={ratio*100+" 100"} strokeLinecap="round"/>}
          </g>
        })}
        <text x="50" y="50" textAnchor="middle" dominantBaseline="central" fontSize="17" fontWeight="700" fill="currentColor">{score}</text>
      </svg>

    </div>
  </Hint>;
}

export function GoalTimeline({goal,until,archived}:{goal:Pick<Goal,"start"|"end">;until:number;archived:boolean}){
  const {tr}=useClasses();
  const duration=goal.end-goal.start;
  const time=duration>0?Math.round(100*Math.min(1,Math.max(0,(until-goal.start)/duration))):until>goal.end?100:0;
  const remaining=(goal.end-until)/day;
  const note=archived?tr("Đã lưu","Archived","保存済み")+" · "+iso(until)
    :remaining<0?tr("Quá hạn","Overdue","期限切れ")
    :remaining===0?tr("Kết thúc hôm nay","Ends today","本日終了")
    :remaining+tr(" ngày còn lại"," days left","日残り");
  return <div className="space-y-2 ml-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardDescription>{iso(goal.start)} → {iso(goal.end)}</CardDescription>
        <strong>{note}</strong>
      </div>
      <svg role="progressbar" aria-label={tr("Thời gian đã qua","Time elapsed","経過時間")} aria-valuenow={time} aria-valuetext={note}
        width="100%" height="20" viewBox="0 0 400 24" preserveAspectRatio="none">
        {Array.from({length:100},(_,i)=><rect key={i} x={4*i} width="2.8" height="24" rx="1.4" fill={i<time?colors[3]:"currentColor"} opacity={i<time?1:0.14}/>)}
      </svg>
  </div>;
}
export function GoalCharts({j,goal,until,phaseScores,empty,progress,latest,scores}:{
  j:Journal;goal:Goal;until:number;phaseScores:PhaseScore[];empty:React.ReactNode;progress:number|null;latest?:number;
  scores:Pick<PhaseScore,"training"|"nutrition"|"recovery">&{adherence:number|null}
}){
  const {tr,locale}=useClasses();
  const {t}=useTranslation();
  const id=useId().replaceAll(":","");
  const height=useProfileStore(s=>s.profile?.height);
  const format=new Intl.NumberFormat(locale,{maximumFractionDigits:1});
  const names={weight:t("home.analysis.weight"),muscle:"SMM",fat:t("home.analysis.bodyFat"),waist:t("home.analysis.waist"),bmi:"BMI"};
  const units={weight:" kg",muscle:" kg",fat:"%",waist:" cm",bmi:""};
  const keys=["weight","muscle","fat","waist","bmi"] as const;
  type Key=typeof keys[number];
  function read(b:Body,k:Key){return k==="bmi"?(height&&height>0?b.weight/(height/100)**2:undefined):b[k]}
  function point(b:Body,k:Key){
    const start=read(goal.baseline,k),target=read(goal.target,k),n=read(b,k);
    if(!start||!target||n==null)return null;
    return Math.round(100*Math.max(0,Math.min(1,start===target?Number(n===target):(n-start)/(target-start))));
  }
  const times=[...new Set([goal.start,...Object.keys(j.body).map(Number).filter(d=>d>=goal.start&&d<=Math.min(goal.end,until))])].sort((a,b)=>a-b);
  const series=times.map(d=>{
    const body=j.body[d]??goal.baseline;
    return {date:iso(d),body,...Object.fromEntries(keys.map(k=>[k,point(body,k)]))};
  });
  const radar=keys.map((k,i)=>{
    const b=series.findLast(row=>read(row.body,k)!=null)?.body??goal.baseline;
    const value=read(b,k),target=read(goal.target,k);
    return {name:names[k],value:point(b,k),full:100,color:colors[i],detail:value!=null&&target?format.format(value)+" / "+format.format(target)+units[k]:"—"};
  });
  const measures=[
    {key:"training",name:tr("Tập luyện","Workout","運動"),color:colors[1]},
    {key:"nutrition",name:t("home.daily.nutrition"),color:colors[2]},
    {key:"recovery",name:t("home.daily.habits"),color:colors[3]}
  ] as const;
  const rows=phaseScores.map((p,i)=>({...p,phase:"P"+String(i+1).padStart(2,"0")}));
  const pct=(v:number|null)=>v==null?"—":Math.round(v*100)+"%";
  const rings=[scores.training,scores.nutrition,scores.recovery];
  const details=measures.map((m,i)=>m.name+": "+pct(rings[i])).join(" · ");
  return <>
    <Card><CardHeader><CardTitle className={heading}>{tr("Tiến độ chỉ số","Metric progress","指標の進捗")}</CardTitle></CardHeader>
      <CardContent className="grid flex-1 grid-cols-2 items-center gap-2">
    <Donut label={tr("Mục tiêu","Goal progress","目標達成率")} value={progress} rings={[progress==null?null:progress/100]}
      detail={latest?tr("Đo gần nhất: ","Last measured: ","最終測定: ")+iso(latest):tr("Chưa có số đo mới","No new measurements","測定なし")}/>
        <ResponsiveContainer width="100%" height={232}><RadarChart data={radar} outerRadius="82%">
          <PolarGrid/><PolarAngleAxis dataKey="name" tickFormatter={v=>v===names.fat?"BF%":v===names.waist?"WC":v} tick={{fontSize:10,fill:"var(--muted-foreground)"}}/>
          <PolarRadiusAxis domain={[0,100]} tick={false} axisLine={false}/>
          <Radar dataKey="full" stroke="currentColor" strokeOpacity={0.25} fill="none" tooltipType="none"/>
          <Radar dataKey="value" stroke={colors[0]} fill={colors[0]} fillOpacity={0.28} dot={{r:3}}/>
          <Tooltip content={({active,payload})=>active&&payload?.length?<Card size="sm"><CardContent>{payload[0].payload.name} · {payload[0].payload.detail}</CardContent></Card>:null}/>
        </RadarChart></ResponsiveContainer>
      </CardContent>

    </Card>
    <Card><CardHeader><CardTitle className={heading}>{tr("Biến động chỉ số","Metric trends","推移")} (%)</CardTitle></CardHeader>
      <CardContent>{series.length<2?empty:<>
        <ResponsiveContainer width="100%" height={232}><AreaChart data={series} margin={{top:8,right:20,bottom:4,left:8}}>
          <defs>{colors.map((color,i)=><linearGradient key={color} id={id+i} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.4}/><stop offset="100%" stopColor={color} stopOpacity={0}/>
          </linearGradient>)}</defs>
          <CartesianGrid vertical={false} strokeOpacity={0.18}/><XAxis dataKey="date" tickFormatter={v=>v.slice(5)} fontSize={10} minTickGap={16}/>
          <YAxis domain={[0,100]} width={28} fontSize={10}/>
          <Tooltip content={({active,payload,label})=>active&&payload?.length?<Card size="sm"><CardContent>{label}{payload.map(p=>{
            const k=p.dataKey as Key;
            return <p key={k}>{names[k]}: {format.format(read(p.payload.body,k)!)}{units[k]} · {p.value}%</p>
          })}</CardContent></Card>:null}/>
          {keys.map((k,i)=><Area key={k} type="monotone" dataKey={k} stroke={colors[i]} strokeWidth={2} strokeDasharray={k==="bmi"?"3 5":undefined} fill={"url(#"+id+i+")"}/>)}
        </AreaChart></ResponsiveContainer>
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">{keys.map((k,i)=><span className="flex items-center gap-1" key={k}><svg width="10" height="10" aria-hidden="true"><circle cx="5" cy="5" r="4" fill={colors[i]}/></svg>{names[k]}</span>)}</div>
      </>}</CardContent>
    </Card>
    <Card><CardHeader><CardTitle className={heading}>{tr("Tuân thủ theo giai đoạn","Adherence by phase","フェーズ別達成率")}</CardTitle></CardHeader>
      <CardContent className="space-y-2">
        <div className="grid grid-cols-2 items-center gap-2">
    <Donut label={tr("Tuân thủ","Adherence","計画達成率")} value={scores.adherence==null?null:scores.adherence*100} rings={rings} detail={details}/>
        {rows.some(r=>!r.upcoming)?<ResponsiveContainer width="100%" height={232}>
          <BarChart layout="vertical" data={rows.filter(r=>!r.upcoming)} barGap={4}>
            <defs>{measures.map(m=><linearGradient key={m.key} id={id+m.key} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={m.color} stopOpacity={0.3}/><stop offset="100%" stopColor={m.color}/>
            </linearGradient>)}</defs>
            <CartesianGrid horizontal={false} strokeOpacity={0.15}/>
            <XAxis type="number" domain={[0,1]} ticks={[0,.5,1]} tickFormatter={pct} fontSize={10}/>
            <YAxis type="category" dataKey="phase" width={28} fontSize={10} tickLine={false} axisLine={false}/>
            <Tooltip filterNull={false} cursor={{fill:"currentColor",opacity:0.06}} content={({active,payload})=>{
              const row:PhaseScore|undefined=payload?.[0]?.payload;
              return active&&row?<Card size="sm"><CardContent><strong>{row.name}</strong>
                {measures.map(m=><p key={m.key}>{m.name}: {pct(row[m.key])}</p>)}
              </CardContent></Card>:null;
            }}/>
            {measures.map(m=><Bar key={m.key} name={m.name} dataKey={m.key} fill={"url(#"+id+m.key+")"} maxBarSize={7} radius={4}/>)}
          </BarChart>
        </ResponsiveContainer>:<CardDescription>{tr("Chưa có giai đoạn bắt đầu.","No phases started.","開始済みのフェーズなし")}</CardDescription>}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">{measures.map(m=><span className="flex items-center gap-1" key={m.key}><svg width="10" height="10" aria-hidden="true"><circle cx="5" cy="5" r="4" fill={m.color}/></svg>{m.name}</span>)}</div>
      </CardContent>
    </Card>
  </>;
}


