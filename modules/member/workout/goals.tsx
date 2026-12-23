"use client";
import { useConfirmation } from "@/components/ui/form-feedback";
import {useState} from "react";
import {MemberBreadcrumb} from "@/components/layout/member-breadcrumb";
import {useTranslation} from "react-i18next";
import {GoalCharts,GoalTimeline,heading} from "./goal-charts";
import {GradientBadge} from "@/components/common/gradient-badge";
import {ArrowUpRight,BicepsFlexed,Droplets,Ruler,Weight} from "lucide-react";
import {Card,CardHeader,CardContent,CardTitle,CardDescription,CardAction} from "@/components/ui/card";
import {Badge} from "@/components/ui/badge";
import {Button} from "@/components/ui/button";
import {Progress} from "@/components/ui/progress";
import {Input} from "@/components/ui/input";
import {Field} from "./fields";
import {useClasses} from "../classes/hooks/use-classes";
import {day} from "../classes/schedule";
import {activePhases,archive,days,iso,plan,type Journal,type Body} from "./model";
import {goalStats} from "./tracking";
import {adherenceStats} from "./journal-panels";
import type {Save} from "./use-journal";

export const goalSurface = "ring-0 bg-card/50 bg-linear-to-r from-primary/8 via-primary/4 to-transparent backdrop-blur-xl";

export function Goals({j,today,save,create,edit,add,resume,view,grid,groups}:{
  j:Journal;today:number;save:Save;create:()=>void;edit:()=>void;add:()=>void;resume:(historyIndex?:number)=>void;view:(start:number)=>void;grid:string;groups:string
}){
  const ask = useConfirmation();
  const {tr}=useClasses();
  const {t}=useTranslation();
  const [history,show]=useState<number>();
  const entry=history==null?undefined:j.history?.[history];
  const goal=entry?.goal??j.goal;
  const until=entry?.closed??today;
  const phases=entry?j.phases.filter(p=>entry.starts.includes(p.start)):activePhases(j);
  const body=entry?.review?.body??j.body;
  const stats=goalStats({...j,body,goal},until);
  const achieved=stats?.metrics.length&&stats.metrics.every(m=>m.ratio===1);
  const dates=phases.flatMap(p=>days(p.start,Math.min(until,p.end)));
  const overall=adherenceStats(j,dates);
  const adherence=entry?.review?entry.review.adherence:overall.adherence;
  const finished=phases.filter(p=>p.end<=until).length;
  const phaseScores=phases.map(p=>{
    const {training,nutrition,recovery,adherence}=adherenceStats(j,days(p.start,Math.min(until,p.end)));
    return {name:p.goal,upcoming:p.start>until,training,nutrition,recovery,adherence};
  });
  const metrics={
    weight:{label:t("home.analysis.weight"),icon:Weight,unit:"kg"},
    muscle:{label:t("home.analysis.smm"),icon:BicepsFlexed,unit:"kg"},
    fat:{label:t("home.analysis.bodyFat"),icon:Droplets,unit:"%"},
    waist:{label:t("home.analysis.waist"),icon:Ruler,unit:"cm"}
  };
  const otherCount=(j.history?.length??0)+Number(!!j.goalDraft);
  const remaining=goal?(goal.end-until)/day:0;
  const latest=goal?Object.keys(body).map(Number).filter(d=>d>=goal.start&&d<=Math.min(until,goal.end)&&stats?.metrics.some(m=>body[d][m.key]!=null)).sort((a,b)=>b-a)[0]:undefined;
  return <>
    <MemberBreadcrumb detail={entry?.goal.name} onBack={()=>show(undefined)}/>
    {goal&&stats&&<Card role="region" aria-labelledby="current-title" className={goalSurface}>
      <CardContent className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <CardTitle className={heading}>{entry?tr("Mục tiêu đã lưu","Archived goal","過去の目標"):tr("Mục tiêu hiện tại","Current goal","現在の目標")}</CardTitle>
        <div className={groups}>
          <h1 id="current-title" className="text-2xl font-semibold">{goal.name}</h1>
          <GradientBadge variant={achieved?"success":entry?"default":remaining<0?"danger":goal.start>today?"default":"warning"}>
            {achieved?tr("Đã đạt","Achieved","達成"):entry?tr("Đã lưu","Archived","履歴"):remaining<0?tr("Quá hạn","Overdue","期限切れ"):goal.start>today?tr("Sắp tới","Upcoming","予定"):tr("Đang thực hiện","In progress","進行中")}
          </GradientBadge>
        </div>
        </div>
        <GoalTimeline goal={goal} until={until} archived={!!entry}/>
      </CardContent>
      <CardContent className="grid auto-rows-fr gap-3 2xl:grid-cols-3">
        <GoalCharts j={{...j,body}} {...{goal,until,phaseScores,latest}} progress={stats.metrics.length?stats.progress:null} scores={{...overall,adherence}} empty={<EmptyArt kind="trend" text={tr("Cần ít nhất hai lần đo để xem xu hướng.","Two measurements needed.","測定が2回必要です")}/>}/>
      </CardContent>
      <CardContent><Card>
        <CardHeader><CardTitle className={heading}>{tr("Các giai đoạn","Training phases","フェーズ")} · {phases.length}</CardTitle>
          <CardAction>{!entry&&!achieved&&<Button onClick={add}>+ {remaining<0?tr("Gia hạn và thêm giai đoạn","Extend & add phase","延長して追加"):tr("Thêm giai đoạn","Add phase","追加")}</Button>}</CardAction>
        </CardHeader>
            {!phases.length&&<EmptyArt kind="phase" text={tr("Thêm giai đoạn đầu tiên để lên lịch tập.","Add a first phase to plan your training.","最初のフェーズを追加してください")}/>}
        <CardContent className={grid}>{phases.map((p,i)=>{
          const scheduled=days(p.start,p.end).filter(d=>plan(p,d).length);
          const count=scheduled.filter(d=>d<=until&&j.logs[d]?.finished).length;
          const future=p.start>until,ended=p.end<until||!!entry;
          const state=future?tr("Sắp tới","Upcoming","予定"):ended?tr("Đã kết thúc","Ended","終了"):tr("Đang tập","Active","進行中");
          const score=phaseScores[i].adherence;
          const targets=[p.weight&&p.weight+" kg",p.muscle&&"SMM "+p.muscle+" kg",p.fat&&t("home.analysis.bodyFat")+" "+p.fat+"%"].filter(Boolean);
          return <Card key={p.start} size="sm"
            className={future||ended?"bg-secondary":"bg-warning/15"}>
            <CardHeader>
              <CardDescription>{String(i+1).padStart(2,"0")}</CardDescription>
              <CardAction><GradientBadge variant={future?"default":ended?"success":"warning"}>{state}</GradientBadge></CardAction>
            </CardHeader>
            <CardContent className="space-y-2">
              <CardTitle className={heading}>{p.goal}</CardTitle>
              <CardDescription>{iso(p.start)} → {iso(p.end)}</CardDescription>
            </CardContent>
            <CardContent className="space-y-2">
              <p>{count}/{scheduled.length} {tr("buổi tập","sessions","回")} · {tr("Tuân thủ","Adherence","達成率")} {score==null?"—":Math.round(score*100)+"%"}</p>
              <Progress value={100*count/(scheduled.length||1)}/>
            </CardContent>
            <CardContent><CardDescription>{targets.join(" · ")}</CardDescription></CardContent>
            <CardContent className="mt-auto flex flex-wrap justify-end gap-2">
              <Button size="icon" variant="ghost" aria-label={tr("Xem chi tiết","View details","詳細")+" "+p.goal} onClick={()=>view(p.start)}><ArrowUpRight/></Button>
            </CardContent>
          </Card>
        })}</CardContent>
      {!entry&&j.draft&&!j.goalDraft&&<div className={groups}>
        <Badge variant="secondary">{tr("Bản nháp giai đoạn","Phase draft","フェーズ下書き")}</Badge>
        {j.draft.goal}
        <Button variant="outline" onClick={()=>resume()}>{tr("Tiếp tục","Resume","再開")}</Button>
      </div>}
      </Card></CardContent>
      {(entry||achieved||(phases.length>0&&finished===phases.length)||remaining<=0)&&<CardContent>
        <Card size="sm">
          <CardHeader>
            <CardTitle className={heading}>{tr("Tổng kết mục tiêu","Goal review","目標の振り返り")}</CardTitle>
            <CardDescription>{tr("Giai đoạn đã kết thúc","Phases ended","終了フェーズ")} {finished}/{phases.length} · {tr("Chỉ số đạt","Targets met","達成項目")} {stats.metrics.filter(m=>m.ratio===1).length}/{stats.metrics.length} · {tr("Tuân thủ","Adherence","遵守率")} {adherence==null?"—":Math.round(adherence*100)+"%"}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {stats.metrics.map(m=><div key={m.key} className="space-y-2">
              <CardDescription>{metrics[m.key].label} · {metrics[m.key].unit}</CardDescription>
              <strong>{m.start} → {m.date==null?"—":m.current} / {m.target}</strong>
              <CardDescription>{m.date==null?tr("Chưa đo","Not measured","未測定"):iso(m.date)+" · "+(m.ratio===1?tr("Đạt","Met","達成"):tr("Chưa đạt","Not met","未達"))}</CardDescription>
            </div>)}
          </CardContent>
          <CardContent>
            {entry?<CardDescription>{iso(entry.closed)} · {entry.review?.note||goal.name}</CardDescription>:
            <form key={goal.start} className="space-y-4" onSubmit={async e=>{
              e.preventDefault();
              const note=String(new FormData(e.currentTarget).get("note")).trim();
              if(!await ask(tr("Kết thúc và lưu mục tiêu vào lịch sử?","Close and archive this goal?","目標を終了して保存しますか？")))return;
              const snapshot=Object.fromEntries(Object.entries(body).filter(([d])=>Number(d)>=goal.start&&Number(d)<=Math.min(today,goal.end)));
              if(save(archive(j,today,{note,adherence,body:snapshot})))show(j.history?.length??0);
            }}>
              <Field>{tr("Nhận xét cuối mục tiêu","Final notes","最終コメント")}<Input name="note" maxLength={500}/></Field>
              <CardDescription>{tr("Kết thúc sẽ chuyển mục tiêu và các giai đoạn vào lịch sử.","Closing archives this goal and its phases.","終了すると目標とフェーズは履歴に移ります。")}
                {j.draft&&!j.goalDraft&&tr(" Bản nháp giai đoạn chưa lưu sẽ bị bỏ."," The phase draft will be discarded."," フェーズの下書きは破棄されます。")}</CardDescription>
              <div className="flex flex-wrap justify-end gap-2">
                {!achieved&&<Button type="button" onClick={j.draft&&!j.goalDraft?()=>resume():add}>{tr("Tiếp tục lập kế hoạch","Continue planning","計画を続ける")}</Button>}
                <Button type="submit" variant={achieved?"default":"outline"}>{achieved?tr("Hoàn tất mục tiêu","Complete goal","完了"):tr("Kết thúc khi chưa đạt","Close as incomplete","未達で終了")}</Button>
              </div>
            </form>}
          </CardContent>
        </Card>
      </CardContent>}
      <CardContent className="flex flex-wrap justify-end gap-2">
        {entry?<Button variant="outline" onClick={()=>show(undefined)}>← {tr("Hiện tại","Current","現在")}</Button>:<Button variant="outline" onClick={edit}>{tr("Sửa mục tiêu","Edit goal","編集")}</Button>}
      </CardContent>
    </Card>}
    {!entry&&<Card role="region" aria-labelledby="others-title" className={goalSurface}>
      <CardHeader>
        <CardTitle className={heading} id="others-title">{j.goal?tr("Mục tiêu khác","Other goals","その他の目標"):tr("Mục tiêu của bạn","Your goals","目標一覧")} · {otherCount}</CardTitle>
        <CardAction><Button onClick={create}>+ {tr("Thêm mục tiêu","New goal","目標を追加")}</Button></CardAction>
      </CardHeader>
      <CardContent className={otherCount>1?"grid gap-3 sm:grid-cols-2 2xl:grid-cols-3":undefined}>
        {[
          ...(j.goalDraft&&j.draft?[{goal:j.goalDraft,items:[...j.pending??[],j.draft],index:undefined,closed:undefined}]:[]),
          ...(j.history??[]).map((h,index)=>({goal:h.goal,items:j.phases.filter(p=>h.starts.includes(p.start)),index,closed:h.closed})).reverse()
        ].map(({goal:g,items,index,closed})=>{
          const result=closed===undefined||index===undefined?undefined:goalStats({...j,body:j.history?.[index]?.review?.body??j.body,goal:g},closed);
          const complete=!!result?.metrics.length&&result.metrics.every(m=>m.ratio===1);
          return <Card key={index??"draft"} size="sm">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className={heading}>{g.name}</CardTitle>
                <Badge variant={complete?"secondary":"outline"}>{index===undefined?tr("Bản nháp","Draft","下書き"):complete?tr("Đã đạt","Achieved","達成"):tr("Chưa hoàn thành","Incomplete","未完了")}</Badge>
              </div>
              <CardDescription className="text-xs">{iso(g.start)} → {iso(closed??g.end)}</CardDescription>
            </CardHeader>
            <CardContent className={groups}>
              {items.length?<><CardDescription className="text-xs">{items.length} {tr("giai đoạn","phases","フェーズ")}</CardDescription>
              <span className="text-sm">{items.map(p=>p.goal).join(" → ")}</span></>:<EmptyArt kind="phase" text={tr("Chưa có giai đoạn","No phases yet","フェーズなし")}/>}
            </CardContent>
            <CardContent>
              <dl className="grid grid-cols-2 gap-3">
                {(Object.keys(metrics) as (keyof Body)[]).map(k=>{
                  if(!g.target[k])return null;
                  const {label,icon:Icon,unit}=metrics[k];
                  return <div key={k}>
                    <dt className="flex items-center gap-1 text-xs text-muted-foreground"><Icon size={14} aria-hidden/>{label}</dt>
                    <dd className="flex flex-wrap items-center gap-1 tabular-nums">
                      <span className="text-xs text-muted-foreground">{g.baseline[k]} →</span>
                      <strong className="text-base font-semibold">{g.target[k]}</strong>
                      <span className="text-xs text-muted-foreground">{unit}</span>
                    </dd>
                  </div>;
                })}
              </dl>
            </CardContent>
            <CardContent className="mt-auto flex flex-wrap items-center justify-end gap-2">
              {result&&<div className="flex flex-1 items-center gap-2"><Progress className="flex-1" value={result.progress}/><strong>{result.progress}%</strong></div>}
              {!complete&&<Button size="sm" onClick={()=>resume(index)}>{tr("Tiếp tục","Resume","再開")} →</Button>}
              {index!==undefined&&<Button size="sm" variant="outline" onClick={e=>{show(index);e.currentTarget.closest("main")?.scrollTo(0,0)}}>{tr("Xem kết quả","View results","結果を見る")}</Button>}
            </CardContent>
          </Card>
        })}
        {!j.goalDraft&&!j.history?.length&&<EmptyArt kind="goal" text={j.goal?tr("Bản nháp và mục tiêu đã lưu sẽ xuất hiện ở đây.","Drafts and past goals will appear here.","下書きと過去の目標がここに表示されます"):tr("Chọn “Thêm mục tiêu” để bắt đầu kế hoạch đầu tiên.","Select New goal to start your first plan.","目標を追加して始めましょう")}/>}
      </CardContent>
    </Card>}
  </>;
}
export function EmptyArt({kind,text}:{kind:"goal"|"phase"|"trend";text:string}){
  return <figure>
    <svg width="100%" height="116" viewBox="0 0 200 116" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="100" cy="60" rx="78" ry="46" fill="var(--primary)" opacity=".07"/>
      <path d="M23 93H177M35 28h8m-4-4v8m122 42h10m-5-5v10" stroke="var(--primary)" strokeWidth="2" opacity=".55"/>
      <g stroke="var(--primary)" strokeWidth="3">
        {kind==="goal"?<>
          <circle cx="95" cy="57" r="35" fill="var(--card)"/>
          <circle cx="95" cy="57" r="23" fill="var(--primary)" fillOpacity=".13"/>
          <circle cx="95" cy="57" r="10" fill="var(--primary)"/>
          <path d="M96 56l40-40m-15 15 2-13 14-10-1 9 10 1-12 12z" fill="var(--primary)" stroke="currentColor" strokeWidth="2"/>
        </>:kind==="phase"?<>
          <path d="M44 84h32V65h30V46h31v38z" fill="var(--primary)" fillOpacity=".14"/>
          <path d="M117 45V12l29 9-29 10" fill="var(--primary)"/>
        </>:<>
          <path d="M43 23v61h114" stroke="currentColor" opacity=".45"/>
          <path d="M58 68l28-23 23 10 34-29" strokeDasharray="5 6"/>
          {[[58,68],[86,45],[109,55],[143,26]].map(([x,y])=><circle key={x} cx={x} cy={y} r="5" fill="var(--card)"/>)}
        </>}
      </g>
    </svg>
    <figcaption><CardDescription>{text}</CardDescription></figcaption>
  </figure>;
}



