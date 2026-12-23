"use client";
import { ExercisePicker } from "./exercise-picker";
import {Field} from "./fields";
import {heading} from "./goal-charts";
import {archive,type Goal} from "./model";
import { useState } from "react";
import { Card,CardTitle,CardHeader,CardContent,CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-time-picker";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { day,format } from "../classes/schedule";
import { useClasses } from "../classes/hooks/use-classes";
import { iso,parse,type Journal,type Phase,type Row,type Targets } from "./model";
import { emptyPlan,PlanSummary,TargetsEditor } from "./phase-panels";
import { energy } from "./tracking";
import type { Save } from "./use-journal";

export function Planner({moves,j,today,source,editing,save,add,finish,cancel,newGoal,back,prior}:{
  moves:string[];newGoal?:Goal;prior?:Phase[];back:(draft:Phase,pending:Phase[])=>void;j:Journal;today:number;source?:Phase;editing:boolean;save:Save;
  add:(rows:Row[],apply:(rows:Row[])=>void)=>React.ReactNode;
  finish:(start:number)=>void;cancel:()=>void
}){
  const {tr,locale}=useClasses();
  const [pending,stage]=useState<Phase[]>(prior??[]);
  const [step,go]=useState(newGoal?1:0);
  const [index,pick]=useState(0);
  const [error,report]=useState("");
  const [saved,mark]=useState(false);
  const [draft,set]=useState<Phase>(()=>{
    const copy=source && !editing && source!==j.draft && !newGoal;
    const goal=newGoal??j.goal;
    const earliest=Math.max(goal?.start??today,(j.phases.at(-1)?.end??0)+day,newGoal?0:today);
    const start=copy?Math.max(earliest,source.end+day):source?.start??earliest;
    const end=source?start+source.end-source.start:goal&&goal.end>=start?Math.min(goal.end,start+20*day):start+20*day;
    return {goal:newGoal?tr("Giai đoạn 1","Phase 1","フェーズ 1"):j.goal?.name??"",weight:0,fat:0,muscle:0,frequency:0,adherence:0,cardio:0,exercise:"",record:0,
      week:Array.from({length:7},()=>[]),...source,start,end,revisions:editing?source?.revisions:undefined,targets:source?.targets??emptyPlan()};
  });
  const targets=draft.targets!;
  const update=(v:Partial<Phase>)=>{set({...draft,...v});mark(false);report("")};
  const configure=(v:Partial<Targets>)=>update({targets:{...targets,...v}});
  const rows=draft.week[index];
  const setRows=(next:Row[])=>update({week:draft.week.map((r,i)=>i===index?next:r)});
  const steps=[tr("Thông tin & mục tiêu","Phase goals","目標"),tr("Lịch tập","Training plan","予定"),tr("Dinh dưỡng","Nutrition","栄養"),tr("Thói quen & phục hồi","Habits & recovery","習慣・回復"),tr("Xác nhận","Review","確認")];
  const week=draft.week.slice(0,1+(draft.end-draft.start)/day);
  const weekday=(i:number)=>format(draft.start+i*day,locale,{weekday:"long"});
  function advance(more=false){
    if(newGoal&&(draft.start<newGoal.start||draft.end>newGoal.end)){
      go(1);report(tr("Giai đoạn phải nằm trong thời gian mục tiêu.","Phase must fit within goal dates.","目標期間を確認"));return;
    }
    if(!newGoal&&j.goal&&draft.start<j.goal.start){go(newGoal?1:0);report(tr("Giai đoạn bắt đầu trước mục tiêu.","Phase starts before goal.","期間を確認"));return}
    if(!draft.goal.trim() || !Number.isFinite(draft.start+draft.end) || draft.start>draft.end || draft.end-draft.start>=366*day ||
      [...j.phases,...pending].some(p=>!(editing&&p.start===source?.start)&&p.start<=draft.end&&p.end>=draft.start)){
      go(newGoal?1:0);report(tr("Kiểm tra tên và ngày: tối đa 366 ngày, không chồng lấn.","Check name and dates: up to 366 days, no overlaps.","名前・期間・重複を確認してください"));return;
    }
    if(Boolean(draft.record)!==Boolean(draft.exercise.trim())){go(newGoal?1:0);report(tr("Nhập cả bài tập và mức PR.","Enter both exercise and PR.","種目とPRを入力"));return}
    if(step>=1 && (!week.flat().length || week.some((_,i)=>targets.aerobic[i]>targets.duration[i]))){
      go(1);report(tr("Cần bài tập và thời lượng không nhỏ hơn cardio.","Add an exercise and include cardio in total minutes.","種目と合計時間を確認してください"));return;
    }
    if(step>=2 && (!energy(targets.training)||!energy(targets.rest))){
      go(2);report(tr("Nhập macro cho ngày tập và ngày nghỉ.","Set training and rest macros.","運動日と休養日の栄養を入力"));return;
    }
    if(step>=3 && !Object.entries(targets.habits).some(([k,v])=>v>0 && (targets.schedule?.[k]?.length??7)>0)){
      go(3);report(tr("Chọn ít nhất một thói quen và ngày áp dụng.","Choose a habit and applicable days.","習慣と曜日を選択"));return;
    }
    report("");
    if(step<4){if(index>=week.length)pick(0);go(step+1);return}
    const others=j.phases.filter(p=>!editing||p.start!==source?.start);
    const from=Math.max(today,draft.start);
    const revisions=editing ? [
      ...(source?.revisions??(source?.targets?[{from:source.start,targets:source.targets}]:[])).filter(v=>v.from<from),
      {from,targets}
    ] : [{from:draft.start,targets}];
    const phase={...draft,revisions,week:draft.week.map((rows,i)=>i<week.length?rows:[])};
    if(more&&newGoal){
      const start=phase.end+day;
      stage([...pending,phase]);
      update({start,end:Math.min(newGoal.end,start+phase.end-phase.start),goal:tr("Giai đoạn ","Phase ","フェーズ ")+(pending.length+2)});
      pick(0);go(1);return;
    }
    const base=newGoal?archive(j,today):j;
    const goal=newGoal??(j.goal?{...j.goal,end:Math.max(j.goal.end,phase.end)}:undefined);
    if(save({...base,goal,pending:editing?j.pending:undefined,goalDraft:editing?j.goalDraft:undefined,draft:editing?j.draft:undefined,phases:[...others,...pending,phase].sort((a,b)=>a.start-b.start)}))finish(draft.start);
  }
  const goals={weight:tr("Cân nặng","Weight","体重")+" kg",fat:tr("Mỡ","Fat","体脂肪")+" %",muscle:tr("Cơ","Muscle","筋肉")+" kg",frequency:tr("Buổi/tuần","Sessions/week","回/週"),adherence:"Adherence %",cardio:"Cardio min / 7d",record:"PR kg"};
  const session={duration:tr("Tổng phút","Total min","合計分"),aerobic:"Cardio (min)",burn:tr("Tiêu hao dự kiến","Planned burn","消費予定")+" kcal"};
  const number=step+(newGoal?2:1),total=newGoal?6:5;
  return <Card><CardHeader><CardTitle className={heading}>{number}/{total} · {steps[step]}</CardTitle>
    <Progress value={number*100/total}/>
    <CardDescription>{newGoal?newGoal.name+" · "+iso(newGoal.start)+" → "+iso(newGoal.end):steps.join(" → ")}</CardDescription>
  </CardHeader><CardContent className="space-y-4">
    {(step===0||newGoal&&step===1) && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <Field>{tr("Tên giai đoạn","Phase name","フェーズ名")}<Input value={draft.goal} onChange={e=>update({goal:e.target.value})}/></Field>
      {(["start","end"] as const).map(k=><Field key={k}>{k==="start"?tr("Bắt đầu","Start","開始"):tr("Kết thúc","End","終了")}
        <DatePicker disabled={editing} value={Number.isFinite(draft[k])?iso(draft[k]):""} required onValueChange={date=>update({[k]:parse(date)})}/>
      </Field>)}
      <Field>PR · {tr("Bài tập","Exercise","種目")}<ExercisePicker moves={moves} saved={j.saved} value={draft.exercise} onChange={exercise=>update({exercise})}/></Field>
      {(Object.keys(goals) as (keyof typeof goals)[]).map(k=><Field key={k}>{goals[k]}
        <Input type="number" step={k==="frequency"?1:"any"} min={0} max={k==="frequency"?7:k==="fat"||k==="adherence"?100:undefined}
          value={draft[k]||""} onChange={e=>{if(e.target.validity.valid)update({[k]:Number(e.target.value)})}}/>
      </Field>)}
    </div>}
    {step===1 && <>
      <CardDescription>{editing?tr("Lịch đã lưu được giữ nguyên. Chỉ tiêu mới áp dụng từ hôm nay.","Schedule locked. New targets apply from today.","予定は固定、目標は本日から適用"):tr("Lặp lại mỗi tuần. Để trống ngày nghỉ.","Repeats weekly. Leave rest days empty.","毎週繰り返し・休養日は空欄")}</CardDescription>
      {week.map((r,i)=><Button key={i} size="sm" variant={index===i?"default":"outline"} onClick={()=>pick(i)}>{weekday(i)} · {r.length}</Button>)}
      {rows.map((row,i)=><p key={i}>{row.name} · {row.kg} kg × {row.reps} · {row.rest??0}s
        {!editing && <Button variant="ghost" onClick={()=>setRows(rows.filter((_,n)=>n!==i))}>×</Button>}</p>)}
      {!editing && add(rows,setRows)}
      {(Object.keys(session) as (keyof typeof session)[]).map(k=><Field key={k}>{session[k]}
        <Input type="number" min={0} max={k==="burn"?undefined:1440} value={targets[k][index]||""}
          onChange={e=>{if(e.target.validity.valid)configure({[k]:targets[k].map((n,i)=>i===index?Number(e.target.value):n)})}}/>
      </Field>)}
      <Field>{tr("Tăng tải mỗi tuần","Weekly increase","週間増量")} (kg)<Input type="number" step="any" min={0} value={targets.increase||""} onChange={e=>{if(e.target.validity.valid)configure({increase:Number(e.target.value)})}}/></Field>
    </>}
    {(step===2||step===3)&&<TargetsEditor kind={step===2?"nutrition":"habits"} value={targets} set={configure} start={draft.start}/>}
    {step===4 && <>
      {newGoal&&<CardDescription>{Object.entries(newGoal.target).filter(([,v])=>v).map(([k,v])=>k+": "+newGoal.baseline[k as keyof Goal["baseline"]]+" → "+v).join(" · ")}</CardDescription>}
      {!newGoal&&j.goal&&draft.end>j.goal.end&&<CardDescription>{tr("Gia hạn mục tiêu đến","Extend goal to","延長")} {iso(draft.end)}</CardDescription>}
      {pending.map(p=><Card key={p.start}><CardHeader><CardTitle className={heading}>{p.goal} · {iso(p.start)} → {iso(p.end)}</CardTitle></CardHeader><PlanSummary phase={p}/></Card>)}
      <CardTitle className={heading}>{draft.goal} · {iso(draft.start)} → {iso(draft.end)}</CardTitle>
      {week.map((r,i)=><p key={i}>{weekday(i)} · {r.length?r.map(x=>x.name+" "+x.kg+"kg × "+x.reps).join(", ")+" · "+targets.duration[i]+" min · "+targets.burn[i]+" kcal":tr("Nghỉ","Rest","休み")}</p>)}
      <PlanSummary phase={draft}/>
    </>}
    {error&&<p role="alert">{error}</p>}
    {saved&&<p role="status">{tr("Đã lưu nháp","Draft saved","下書き保存済み")}</p>}
  </CardContent><CardContent className="flex flex-wrap items-center gap-2">
    <Button variant="ghost" onClick={cancel}>{tr("Hủy","Cancel","キャンセル")}</Button>
    {step>0&&<Button variant="outline" onClick={()=>{report("");if(newGoal&&step===1){
      if(pending.length){set(pending[pending.length-1]);stage(pending.slice(0,-1));pick(0);go(4);mark(false)}
      else back(draft,pending)
    }else go(step-1)}}>{tr("Quay lại","Back","戻る")}</Button>}
    {!editing&&<Button variant="secondary" disabled={!Number.isFinite(draft.start+draft.end)} onClick={()=>mark(save({...j,draft,goalDraft:newGoal,pending}))}>{tr("Lưu nháp","Save draft","下書き保存")}</Button>}
    {step===4&&newGoal&&draft.end<newGoal.end&&<Button variant="outline" onClick={()=>advance(true)}>+ {tr("Thêm giai đoạn tiếp theo","Plan next phase","次のフェーズ")}</Button>}
    <Button onClick={()=>advance()}>{step<4?tr("Tiếp tục","Next","次へ"):tr("Kích hoạt","Activate phase","有効化")}</Button>
  </CardContent></Card>;
}
