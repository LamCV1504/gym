import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from "@/components/ui/select";
import {EmptyArt} from "@/components/common/empty-art";
import { useId,useState } from "react";
import { CartesianGrid, Line, ComposedChart, Area, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Translate } from "../classes/hooks/use-classes";
import { best, days, iso, scheduled, sets, volume, type Journal, type Phase } from "./model";

function series(journal: Journal, phase: Phase, today: number, exercise: string) {
  return days(phase.start, Math.min(today, phase.end)).map(date => {
    const log = journal.logs[date];
    const rows = sets(log);
    const matching = rows.filter(row => row.name === exercise);
    return {
      date: iso(date),
      planned: scheduled(phase,date),
      completed: !!log?.finished,
      volume: volume(rows),
      minutes: log?.minutes ?? 0,
      cardio: log?.cardio ?? 0,
      strength: matching.length ? best(matching, exercise) : null,
      reps: matching.length ? matching.reduce((sum, row) => sum + row.reps, 0) : null,
      weight: journal.body[date]?.weight ?? null,
      muscle: journal.body[date]?.muscle ?? null,
      fat: journal.body[date]?.fat ?? null,
    };
  });
}

type Props = { journal: Journal; phase: Phase; today: number; tr: Translate; locale: string };

export function Analytics({ journal, phase, today, tr }: Props) {
  const fillId=useId().replaceAll(":","");
  const earlier = journal.phases.filter(p => p.end < phase.start && p.end <= today);
  const [compare, setCompare] = useState(earlier.at(-1)?.start ?? 0);
  const previous = earlier.find(p => p.start === compare);
  const metrics = {
    volume: tr("Khối lượng tập","Volume","運動量") + " (kg)",
    minutes: tr("Thời gian","Duration","時間") + " (min)",
    cardio: "Cardio (min)",
    strength: tr("Tạ cao nhất","Max load","最大重量") + " (kg)",
    reps: tr("Tổng số lần","Total reps","合計回数"),
    weight: tr("Cân nặng","Weight","体重") + " (kg)",
    fat: tr("Mỡ cơ thể","Body fat","体脂肪") + " (%)",
    muscle: tr("Khối cơ","Muscle mass","筋肉量") + " (kg)",
  };
  const [metric, setMetric] = useState<keyof typeof metrics>("volume");
  const names = new Set<string>();
  for (const p of previous ? [phase, previous] : [phase]) {
    for (const date of days(p.start, Math.min(p.end,today))) {
      sets(journal.logs[date]).forEach(row => names.add(row.name));
    }
  }
  const [choice, choose] = useState("");
  const exercise = names.has(choice) ? choice : [...names][0] ?? "";
  if (today < phase.start) return <p>{tr("Bắt đầu","Starts","開始")} · {iso(phase.start)}</p>;
  const current = series(journal, phase, today, exercise);
  const baseline = previous ? series(journal, previous, today, exercise) : [];
  const points = current.map((item,i) => ({
    day: i+1, value: item[metric], prior: baseline[i]?.[metric],
    dates: [item.date,baseline[i]?.date].filter(Boolean).join(" / "),
  }));
  const noComparison=tr("Không so sánh","No comparison","比較なし");
  const selectedLabel = tr("Đang chọn","Selected","選択中");
  const previousLabel = tr("Đối chiếu","Comparison","比較");
  return <section className="min-w-0 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Select value={String(compare)} onValueChange={v=>{if(v!==null)setCompare(Number(v))}}>
        <SelectTrigger aria-label={previousLabel}><SelectValue>{previous?previousLabel+": "+previous.goal+" · "+iso(previous.start):noComparison}</SelectValue></SelectTrigger>
        <SelectContent>
        <SelectItem value="0">{noComparison}</SelectItem>
        {earlier.map(p=><SelectItem key={p.start} value={String(p.start)}>{previousLabel}: {p.goal} · {iso(p.start)}</SelectItem>)}
      </SelectContent></Select>
    </div>
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Select value={metric} onValueChange={v=>{if(v)setMetric(v as keyof typeof metrics)}}>
          <SelectTrigger aria-label={tr("Chỉ số","Metric","指標")}><SelectValue>{metrics[metric]}</SelectValue></SelectTrigger>
          <SelectContent>
          {Object.entries(metrics).map(([k,v])=><SelectItem key={k} value={k}>{v}</SelectItem>)}
        </SelectContent></Select>
        {(metric==="strength" || metric==="reps") && names.size>0 &&
          <Select value={exercise} onValueChange={v=>{if(v)choose(v)}}>
            <SelectTrigger aria-label={tr("Bài tập","Exercise","種目")}><SelectValue>{exercise}</SelectValue></SelectTrigger>
            <SelectContent>
            {[...names].map(n=><SelectItem key={n} value={n}>{n}</SelectItem>)}
          </SelectContent></Select>}
        <span className="text-sm text-primary-text">● {selectedLabel}</span>
        {previous && <span className="text-sm text-muted-foreground">┄ {previousLabel}</span>}
      </div>
      {points.some(p=>p.value!=null || p.prior!=null) ?
        <div className="mt-4 h-60 text-xs">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={points} margin={{top:10,right:14}}>
              <defs><linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1"><stop stopColor="var(--primary)" stopOpacity={0.45}/><stop offset="1" stopColor="var(--primary)" stopOpacity={0}/></linearGradient></defs>
              <CartesianGrid vertical={false} stroke="var(--border)"/>
              <XAxis dataKey="day" tickLine={false} minTickGap={18}/>
              <YAxis width={52} axisLine={false} tickLine={false}/>
              <Tooltip labelFormatter={label=>points[Number(label)-1]?.dates} contentStyle={{background:"var(--card)",borderRadius:12}}/>
              {previous && <Line type="monotone" connectNulls dataKey="prior" name={previousLabel} stroke="var(--muted-foreground)" strokeDasharray="5 4" isAnimationActive={false}/>}
              <Area type="monotone" connectNulls fill={"url(#"+fillId+")"} dataKey="value" name={selectedLabel} stroke="var(--primary)" strokeWidth={3} isAnimationActive={false}/>
            </ComposedChart>
          </ResponsiveContainer>
        </div> : <EmptyArt text={tr("Chưa có số liệu","No measurements","データなし")}/>}
    </div>
  </section>;
}


