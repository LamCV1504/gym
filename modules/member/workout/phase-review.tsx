"use client";

import {ClipboardCheck,ClipboardPen} from "lucide-react";
import {Hint} from "@/components/ui/tooltip";
import {Button} from "@/components/ui/button";
import {useState} from "react";
import {Dialog,DialogContent,DialogHeader} from "@/components/ui/dialog";
import {journalBody,journalFooter} from "./journal-layout";

import {useClasses} from "../classes/hooks/use-classes";
import {Field} from "./fields";

import {adherenceStats} from "./journal-panels";
import {activePhases,days,iso,type Journal,type Phase} from "./model";
import type {Save} from "./use-journal";

export function PhaseReview({j,phase,today,save,select,body,create}:{
  j:Journal;phase:Phase;today:number;save:Save;select:(d:number)=>void;body:()=>void;create:(p:Phase)=>void
}){
  const {tr}=useClasses();
  const [open,setOpen]=useState(false);
  const [editing,setEditing]=useState(false);
  const [failed,setFailed]=useState(false);
  const archive=j.history?.find(h=>h.starts.includes(phase.start));
  const list=archive?j.phases.filter(p=>archive.starts.includes(p.start)):activePhases(j);
  const next=list.find(p=>p.start>phase.end);
  const dates=days(phase.start,Math.min(phase.end,archive?.closed??today));
  const stats=adherenceStats(j,dates);
  const review=j.reviews?.[phase.start];
  const measured=dates.filter(d=>j.body[d]).at(-1);
  const items=[
    [tr("Tập luyện","Training","運動"),stats.training,tr("Điều chỉnh lịch tập cho phù hợp hơn.","Adjust the training schedule.","運動日程を見直しましょう。")],
    [tr("Ăn uống","Nutrition","栄養"),stats.nutrition,tr("Rà soát khẩu phần theo mục tiêu macro.","Review portions against macro targets.","栄養目標に合わせて食事量を確認しましょう。")],
    [tr("Nghỉ ngơi","Recovery","回復"),stats.recovery,tr("Điều chỉnh lịch thói quen và phục hồi.","Review the recovery routine.","回復習慣を見直しましょう。")]
  ] as const;
  const weakest=items.filter(([,v])=>v!=null).sort((a,b)=>a[1]!-b[1]!)[0];
  const suggestion=!weakest?tr("Chưa đủ dữ liệu đánh giá.","Not enough data to assess.","記録不足です。"):
    stats.adherence!=null&&Math.round(stats.adherence*100)<phase.adherence?weakest[2]:
    tr("Duy trì kế hoạch và đối chiếu số đo trước khi tăng tải.","Keep the routine and review measurements before progressing.","現行の計画を維持し、測定値を確認しましょう。");
  const editable=!archive&&(!review||editing);
  const title=tr("Đánh giá giai đoạn","Phase review","フェーズ振り返り");
  const noteLabel=tr("Điều cần duy trì hoặc thay đổi","What to keep or change","継続・改善する点");
  const viewOnly=!!(review||archive);
  const actionLabel=viewOnly?tr("Xem đánh giá","View Review","振り返りを見る"):tr("Đánh giá giai đoạn","Review Phase","フェーズを振り返る");
  return <Dialog open={open} onOpenChange={setOpen}>
    <Hint text={actionLabel}>
      <Button size="icon" variant={viewOnly?"outline":"default"} aria-label={actionLabel} aria-haspopup="dialog" onClick={()=>{
        setEditing(false);
        setFailed(false);
        setOpen(true);
      }}>
        {viewOnly?<ClipboardCheck aria-hidden/>:<ClipboardPen aria-hidden/>}
      </Button>
    </Hint>
    <DialogContent className="inset-0 m-auto flex h-[min(32rem,92dvh)] w-[94vw] max-w-2xl flex-col overflow-hidden rounded-2xl">
      <div className="shrink-0 px-5 py-4">
        <DialogHeader title={title+" · "+phase.goal} closeLabel={tr("Đóng","Close","閉じる")} onClose={()=>setOpen(false)}/>
      </div>
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={e=>{
        e.preventDefault();
        if(!editable)return;
        const note=String(new FormData(e.currentTarget).get("note")).trim();
        if(save({...j,reviews:{...j.reviews,[phase.start]:{date:today,note}}}))setOpen(false);
        else setFailed(true);
      }}>
        <div className={journalBody}>
          <div className="flex flex-wrap justify-between gap-2">
            <strong>{tr("Tuân thủ","Adherence","達成率")} {stats.adherence==null?"—":Math.round(stats.adherence*100)+"%"} / {phase.adherence}%</strong>
            <span className="text-muted-foreground">{tr("Lần đo cuối","Last measurement","最終測定")} · {measured?iso(measured):"—"}</span>
          </div>
          <dl className="grid grid-cols-3 gap-3">
            {items.map(([label,v])=><div key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-xl font-semibold">{v==null?"—":Math.round(v*100)+"%"}</dd>
            </div>)}
          </dl>
          <p>{suggestion}</p>
          {editable?<Field>{noteLabel}
            <textarea className="min-h-24 w-full resize-none rounded-xl border border-input bg-foreground/5 p-3" name="note" defaultValue={review?.note} maxLength={500}/>
          </Field>:review?<div className="space-y-2">
            <p className="text-muted-foreground">{tr("Đã đánh giá","Reviewed","確認済み")} · {iso(review.date)}</p>
            <p className="whitespace-pre-wrap wrap-anywhere">{review.note||"—"}</p>
          </div>:<p>{tr("Giai đoạn đã lưu trữ, chưa có ghi chú.","Archived phase without notes.","記録済みのメモはありません。")}</p>}
          {failed&&<p role="alert" className="text-destructive">{tr("Không lưu được đánh giá.","Could not save review.","保存できませんでした。")}</p>}
        </div>
        <footer className={journalFooter}>
          <Button type="button" variant="ghost" onClick={body}>InBody & Photos</Button>
          {!next&&!archive&&j.goal&&<Button type="button" variant={editable?"outline":"default"} onClick={()=>j.draft||j.goalDraft?select(0):create({...phase,goal:""})}>
                {j.draft||j.goalDraft?tr("Xem bản nháp","View drafts","下書き"):tr("Lập giai đoạn tiếp theo","Plan next phase","次の計画")} →
              </Button>}
          {editable&&<Button type="submit">{review?tr("Lưu thay đổi","Save changes","変更を保存"):tr("Hoàn thành giai đoạn","Complete phase","完了を確認")}</Button>}
            {!editable&&!archive&&<Button type="button" variant="outline" onClick={()=>setEditing(true)}>{tr("Sửa đánh giá","Edit review","編集")}</Button>}
        </footer>
      </form>
    </DialogContent>
  </Dialog>;
}
