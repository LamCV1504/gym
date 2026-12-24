"use client";

import {Button} from "@/components/ui/button";
import {Card,CardContent,CardDescription,CardHeader,CardTitle} from "@/components/ui/card";
import {Input} from "@/components/ui/input";
import {useClasses} from "../classes/hooks/use-classes";
import {Field} from "./fields";
import {heading} from "./goal-charts";
import {adherenceStats} from "./journal-panels";
import {activePhases,days,iso,type Journal,type Phase} from "./model";
import type {Save} from "./use-journal";

export function PhaseReview({j,phase,today,save,select,body,create}:{
  j:Journal;phase:Phase;today:number;save:Save;select:(d:number)=>void;body:()=>void;create:(p:Phase)=>void
}){
  const {tr}=useClasses();
  const archive=j.history?.find(h=>h.starts.includes(phase.start));
  const list=archive?j.phases.filter(p=>archive.starts.includes(p.start)):activePhases(j);
  const next=list.find(p=>p.start>phase.end);
  const dates=days(phase.start,Math.min(phase.end,archive?.closed??today));
  const stats=adherenceStats(j,dates);
  const review=j.reviews?.[phase.start];
  const measured=dates.filter(d=>j.body[d]).at(-1);
  const items=[
    [tr("Tập luyện","Training","運動"),stats.training,tr("Điều chỉnh lịch tập cho phù hợp hơn.","Adjust the training schedule.","運動日程を見直しましょう。")],
    [tr("Dinh dưỡng","Nutrition","栄養"),stats.nutrition,tr("Rà soát khẩu phần theo mục tiêu macro.","Review portions against macro targets.","栄養目標に合わせて食事量を確認しましょう。")],
    [tr("Thói quen","Habits","習慣"),stats.recovery,tr("Điều chỉnh lịch thói quen và phục hồi.","Review the recovery routine.","回復習慣を見直しましょう。")]
  ] as const;
  const weakest=items.filter(([,v])=>v!=null).sort((a,b)=>a[1]!-b[1]!)[0];
  const suggestion=!weakest?tr("Chưa đủ dữ liệu đánh giá.","Not enough data to assess.","記録不足です。"):
    stats.adherence!=null&&Math.round(stats.adherence*100)<phase.adherence?weakest[2]:
    tr("Duy trì kế hoạch và đối chiếu số đo trước khi tăng tải.","Keep the routine and review measurements before progressing.","現行の計画を維持し、測定値を確認しましょう。");
  return <Card>
    <CardHeader>
      <CardTitle className={heading}>{tr("Tổng kết giai đoạn","Phase review","フェーズ振り返り")}</CardTitle>
      <CardDescription>{tr("Tuân thủ","Adherence","達成率")}: {stats.adherence==null?"—":Math.round(stats.adherence*100)+"%"} / {phase.adherence}% · {tr("Lần đo cuối","Last measurement","最終測定")}: {measured?iso(measured):"—"}</CardDescription>
    </CardHeader>
    <CardContent className="grid gap-3 sm:grid-cols-3">
      {items.map(([label,v])=><div key={label}><CardDescription>{label}</CardDescription><strong>{v==null?"—":Math.round(v*100)+"%"}</strong></div>)}
    </CardContent>
    <CardContent className="space-y-4">
      <p>{suggestion}</p>
      {review&&<CardDescription>{tr("Đã tổng kết","Reviewed","確認済み")} · {iso(review.date)} {archive&&review.note}</CardDescription>}
      {!archive&&<form className="space-y-4" onSubmit={e=>{
        e.preventDefault();
        const note=String(new FormData(e.currentTarget).get("note")).trim();
        save({...j,reviews:{...j.reviews,[phase.start]:{date:today,note}}});
      }}>
        <Field>{tr("Điều cần duy trì hoặc thay đổi","What to keep or change","継続・改善する点")}<Input name="note" defaultValue={review?.note} maxLength={500}/></Field>
        <Button type="submit" variant="outline">{review?tr("Cập nhật tổng kết","Update review","更新"):tr("Xác nhận hoàn thành Phase","Complete phase","完了を確認")}</Button>
      </form>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={body}>InBody & Photos</Button>
        {next?<Button onClick={()=>select(next.start)}>{tr("Giai đoạn tiếp theo","Next phase","次のフェーズ")} · {next.goal} →</Button>:
          !archive&&j.goal&&<Button onClick={()=>j.draft||j.goalDraft?select(0):create({...phase,goal:""})}>
            {j.draft||j.goalDraft?tr("Xem bản nháp","View drafts","下書き"):tr("Lập giai đoạn tiếp theo","Plan next phase","次の計画")} →
          </Button>}
      </div>
    </CardContent>
  </Card>;
}
