"use client";
import {EmptyArt} from "@/components/common/empty-art";
import { useConfirmation } from "@/components/ui/form-feedback";
import {useState} from "react";
import {MemberBreadcrumb, scrollContentToTop} from "@/components/layout/member-breadcrumb";
import {useTranslation} from "react-i18next";
import {usePhaseComparison} from "./analytics";
import {GoalCharts,GoalTimeline,heading} from "./goal-charts";
import {GradientBadge} from "@/components/common/gradient-badge";
import {GitCompareArrows,X,ArrowUpRight,BicepsFlexed,Droplets,Pencil,Ruler,Trash2,Weight} from "lucide-react";
import {Card,CardHeader,CardContent,CardTitle,CardDescription,CardAction} from "@/components/ui/card";
import {Badge} from "@/components/ui/badge";
import {Button} from "@/components/ui/button";
import {Progress} from "@/components/ui/progress";
import { ListSearch, matchesSearch } from "@/components/ui/list-tools";
import {GoalFilter} from "./goal-filter";
import {filterGoals,goalList,type GoalSource,type GoalStatus} from "./goal-list";
import {MemberCoaching} from "./coaching-panel";
import type {Coaching} from "./use-coaching";
import {Input} from "@/components/ui/input";
import {Field} from "./fields";
import {useClasses} from "../classes/hooks/use-classes";
import {day} from "../classes/schedule";
import {activePhases,archive,days,iso,scheduled,type Journal,type Body} from "./model";
import {goalStats} from "./tracking";
import {adherenceStats} from "./journal-panels";
import type {Save} from "./use-journal";


export function Goals({coaching,j,today,save,create,edit,add,resume,view,grid,groups}:{
  coaching?:Coaching;j:Journal;today:number;save:Save;create:()=>void;edit:()=>void;add:()=>void;resume:(historyIndex?:number)=>void;view:(start:number)=>void;grid:string;groups:string
}){
  const ask = useConfirmation();
  const {tr}=useClasses();
  const {t}=useTranslation();
  const [history,show]=useState<number>();
  const entry=history==null?undefined:j.history?.[history];
  const [search,setSearch]=useState("");
  const [statuses,setStatuses]=useState<GoalStatus[]>([]);
  const [source,setSource]=useState<GoalSource|"all">("all");
  const labels={
    draft:tr("Bản nháp","Draft","下書き"),scheduled:tr("Đã lên lịch","Scheduled","予定済み"),
    pending:tr("Chờ duyệt","Pending","承認待ち"),changes:tr("Cần chỉnh sửa","Changes requested","修正依頼"),
    paused:tr("Tạm dừng","Paused","一時停止"),
    rejected:tr("Đã từ chối","Rejected","却下"),
    completed:tr("Hoàn thành","Completed","完了"),archived:tr("Lưu trữ","Archived","アーカイブ")
  };
  const plans=coaching?.data?.plans??[];
  const {current,others}=goalList(j,plans,today);
  const visible=filterGoals(others,statuses,source).filter(item=>matchesSearch(item.goal.name,search));
  const activePT=plans.find(r=>r.id===current?.id&&!r.closed);
  const goal=entry?.goal??current;
  const readOnly=goal?.source==="TRAINER";
  const until=entry?.closed??today;
  const phases=entry?j.phases.filter(p=>entry.starts.includes(p.start)):activePhases(j);
  const canCompare=phases.filter(p=>p.start<=until).length>=2;
  const body=entry?.review?.body??j.body;
  const [comparison,setComparison]=useState<{scope:string;starts:number[]}>();
  const scope=JSON.stringify([history,goal?.id,goal?.start]);
  const comparing=comparison?.scope===scope;
  const compareLabel=comparing?tr("Hủy so sánh","Exit comparison","比較を終了"):tr("So sánh","Compare","比較");
  const completed=phases.filter(p=>p.start<=until&&(entry||j.reviews?.[p.start])).map(p=>p.start);
  const selected=comparing?comparison.starts:completed;
  const {controls,chart}=usePhaseComparison({...j,body},canCompare?phases.filter(p=>p.start<=until&&selected.includes(p.start)):[],until);
  const stats=goalStats({...j,body,goal},until);
  const achieved=stats?.metrics.length&&stats.metrics.every(m=>m.ratio===1);
  const dates=phases.flatMap(p=>days(p.start,Math.min(until,p.end)));
  const overall=adherenceStats(j,dates);
  const adherence=entry?.review?entry.review.adherence:overall.adherence;
  const finished=phases.filter(p=>j.reviews?.[p.start]).length;
  const ready=!!phases.length&&finished===phases.length;
  const started=phases.some(p=>p.start<=today||p.startedAt||j.reviews?.[p.start]||days(p.start,Math.min(until,p.end)).some(d=>j.logs[d]?.finished||j.logs[d]?.rows.some(r=>r.done)));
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
  const otherCount=visible.length;
  const remaining=goal?(goal.end-until)/day:0;
  const latest=goal?Object.keys(body).map(Number).filter(d=>d>=goal.start&&d<=Math.min(until,goal.end)&&stats?.metrics.some(m=>body[d][m.key]!=null)).sort((a,b)=>b-a)[0]:undefined;
  return <>
    <MemberBreadcrumb detail={entry?.goal.name} onBack={()=>show(undefined)}/>
    {!entry&&!current&&<Card role="region" aria-labelledby="current-title">
      <CardHeader><CardTitle className={heading} id="current-title">{tr("Mục tiêu hiện tại","Current goal","現在の目標")}</CardTitle></CardHeader>
      <CardContent className="flex flex-col items-center">
        <EmptyArt text={tr("Bạn chưa có mục tiêu hiện tại.","You have no active goal.","現在の目標はありません。")}/>
        <Button onClick={create}>+ {tr("Thêm mục tiêu","Add goal","目標を追加")}</Button>
      </CardContent>
    </Card>}
    {goal&&stats&&<Card variant={entry?"default":"featured"} role="region" aria-labelledby="current-title">
      <CardContent className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <CardTitle className={heading}>{entry?tr("Mục tiêu đã lưu","Archived goal","過去の目標"):tr("Mục tiêu hiện tại","Current goal","現在の目標")}</CardTitle>
        <div className={groups}>
          <div className="flex min-w-0 items-center gap-2">
            <span id="current-title" className={entry ? "sr-only" : "wrap-anywhere text-2xl font-semibold"}>{goal.name}</span>
            {!entry&&!readOnly&&!ready&&!achieved&&(
              <Button size="icon" variant="ghost" className="size-8 shrink-0" onClick={edit}
                aria-label={tr("Sửa mục tiêu","Edit goal","編集")} title={tr("Sửa mục tiêu","Edit goal","編集")}>
                <Pencil className="size-4" />
              </Button>
            )}
          </div>
          <Badge variant="secondary">{readOnly?"PT · "+goal.trainerName:tr("Kế hoạch cá nhân","Personal plan","個人計画")}</Badge>
          <GradientBadge variant={entry?"success":started?"warning":"default"}>
            {entry?tr("Đã lưu","Archived","履歴"):ready?tr("Chờ xác nhận","Awaiting confirmation","確認待ち"):started?tr("Đang thực hiện","In progress","進行中"):tr("Đã lên kế hoạch","Planned","計画済み")}
          </GradientBadge>
          {!entry&&remaining<0&&<GradientBadge variant="danger">{tr("Quá hạn","Overdue","期限切れ")}</GradientBadge>}
          {!!achieved&&<GradientBadge variant="success">{tr("Đạt chỉ tiêu","Targets met","達成")}</GradientBadge>}
        </div>
        </div>
        {goal.description && <p className="basis-full whitespace-pre-wrap break-words text-sm text-muted-foreground">{goal.description}</p>}
        <GoalTimeline goal={goal} until={until} archived={!!entry}/>
      </CardContent>
      {coaching&&activePT&&!entry&&<CardContent><MemberCoaching api={coaching} record={activePT} j={j} today={today}/></CardContent>}
      <CardContent className="grid auto-rows-fr gap-3 2xl:grid-cols-3">
        <GoalCharts j={{...j,body}} {...{goal,until,phaseScores,latest}} progress={stats.metrics.length?stats.progress:null} scores={{...overall,adherence}} empty={<EmptyArt text={tr("Cần ít nhất hai lần đo để xem xu hướng.","Two measurements needed.","測定が2回必要です")}/>}/>
      </CardContent>
      <CardContent className={canCompare?"grid min-w-0 gap-4 lg:grid-cols-[minmax(18rem,34%)_minmax(0,1fr)]":undefined}>
        <Card className="min-w-0">
        <CardHeader className="flex flex-wrap items-center justify-between gap-2"><CardTitle className={heading}>{tr("Các giai đoạn","Training phases","フェーズ")} · {phases.length}</CardTitle>
          <div className="flex flex-wrap gap-2">
            {canCompare&&<Button size="icon" variant="outline" aria-label={compareLabel} title={compareLabel}
              onClick={()=>setComparison(comparing?undefined:{scope,starts:completed})}>
              {comparing?<X/>:<GitCompareArrows/>}
            </Button>}
            {!entry&&!readOnly&&<Button onClick={add}>+ {remaining<0?tr("Gia hạn và thêm giai đoạn","Extend & add phase","延長して追加"):tr("Thêm giai đoạn","Add phase","追加")}</Button>}
          </div>
        </CardHeader>
        {canCompare&&comparing&&<CardContent>{controls}</CardContent>}
            {!phases.length&&<EmptyArt text={tr("Thêm giai đoạn đầu tiên để lên lịch tập.","Add a first phase to plan your training.","最初のフェーズを追加してください")}/>}
        <CardContent className={canCompare?"branch-class-list grid auto-rows-max content-start min-w-0 gap-3 overflow-y-auto max-h-[22rem] py-1":grid}>{phases.map((p,i)=>{
          const scheduledDays=days(p.start,p.end).filter(d=>scheduled(p,d));
          const count=scheduledDays.filter(d=>d<=until&&j.logs[d]?.finished).length;
          const future=p.start>until,ended=!!j.reviews?.[p.start]||!!entry;
          const state=future?tr("Sắp tới","Upcoming","予定"):ended?tr("Đã kết thúc","Ended","終了"):p.end<until?tr("Quá hạn","Overdue","期限切れ"):p.start<=until||p.startedAt||count?tr("Đang tập","Active","進行中"):tr("Đã lên kế hoạch","Planned","計画済み");
          const score=phaseScores[i].adherence;
          const targets=[p.weight&&p.weight+" kg",p.muscle&&"SMM "+p.muscle+" kg",p.fat&&t("home.analysis.bodyFat")+" "+p.fat+"%"].filter(Boolean);
          const checked=selected.includes(p.start);
          return <div key={p.start} className={comparing?"flex items-center gap-3":"contents"}>
            {comparing&&<input id={"compare-phase-"+p.start} type="checkbox" className="size-4 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed"
              disabled={future} checked={checked} aria-label={p.goal+" · "+iso(p.start)}
              onChange={()=>setComparison({scope,starts:checked?selected.filter(d=>d!==p.start):[...selected,p.start]})}/>}
          <Card surface="inset" size="sm"
            className={comparing?"relative min-w-0 flex-1 "+(future?"opacity-50":checked?"ring-2 ring-inset ring-primary bg-primary/5":""):future||ended?"":"ring-1 ring-primary/40"}>
            {comparing&&!future&&<label htmlFor={"compare-phase-"+p.start} className="absolute inset-0 z-10 cursor-pointer rounded-xl"/>}
            <CardHeader>
              <CardTitle className="flex items-baseline gap-2 break-words">
                <span className={heading}>{String(i+1).padStart(2,"0")}</span>{p.goal}
              </CardTitle>
              <CardAction><GradientBadge variant={future?"default":ended?"success":"warning"}>{state}</GradientBadge></CardAction>
            </CardHeader>
            <CardContent className="space-y-2">
              <CardDescription>{iso(p.start)} → {iso(p.end)}</CardDescription>
            </CardContent>
            <CardContent className="space-y-2">
              <p>{count}/{scheduledDays.length} {tr("buổi tập","sessions","回")} · {tr("Tuân thủ","Adherence","達成率")} {score==null?"—":Math.round(score*100)+"%"}</p>
              <Progress value={100*count/(scheduledDays.length||1)}/>
            </CardContent>
            <CardContent className="mt-auto flex items-center justify-between gap-2">
              <CardDescription>{targets.join(" · ")}</CardDescription>
              <div className="flex shrink-0 items-center gap-2">
                <Button type="button" className="relative z-20" size="icon" variant="ghost"
                  title={tr("Xem chi tiết","View details","詳細")}
                  aria-label={tr("Xem chi tiết","View details","詳細")+" "+p.goal}
                  onClick={()=>view(p.start)}><ArrowUpRight/></Button>
              </div>
            </CardContent>
          </Card></div>
        })}</CardContent>
      {!entry&&j.draft&&!j.goalDraft&&<div className={groups}>
        <Badge variant="secondary">{tr("Bản nháp giai đoạn","Phase draft","フェーズ下書き")}</Badge>
        {j.draft.goal}
        <Button variant="outline" onClick={()=>resume()}>{tr("Tiếp tục","Resume","再開")}</Button>
      </div>}
        </Card>
        {canCompare&&<Card className="min-w-0">
          <CardHeader><CardTitle className={heading}>{tr("So sánh giai đoạn","Phase comparison","フェーズ比較")}</CardTitle></CardHeader>
          <CardContent className="min-w-0">
            {selected.length?chart:<EmptyArt text={comparing?tr("Chọn giai đoạn ở danh sách bên trái.","Select phases from the list.","一覧から選択してください。"):tr("Chưa có giai đoạn hoàn thành. Nhấn So sánh để chọn.","No completed phases yet. Use Compare to select phases.","終了したフェーズがありません。")}/>}
            {selected.length===1&&<CardDescription className="mt-2">{comparing?tr("Chọn ít nhất hai giai đoạn để so sánh.","Select at least two phases to compare.","比較するフェーズを2つ以上選択してください。"):tr("Mặc định hiển thị các giai đoạn đã kết thúc.","Completed phases are shown by default.","終了したフェーズを表示しています。")}</CardDescription>}
          </CardContent>
        </Card>}
      </CardContent>
      {(entry||(!readOnly&&ready))&&<CardContent>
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
                <Button type="submit" variant={achieved?"default":"outline"}>{tr("Xác nhận hoàn thành mục tiêu","Confirm completion","完了を確認")}</Button>
              </div>
            </form>}
          </CardContent>
        </Card>
      </CardContent>}
      {entry&&<CardContent className="flex justify-end">
        <Button variant="outline" onClick={()=>show(undefined)}>← {tr("Hiện tại","Current","現在")}</Button>
      </CardContent>}
    </Card>}
    {!entry&&<Card role="region" aria-labelledby="others-title">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle className={heading} id="others-title">{tr("Mục tiêu khác","Other goals","その他の目標")} · {otherCount}</CardTitle>
        <div className="ml-auto flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <ListSearch value={search} change={setSearch} label={tr("Tìm mục tiêu","Search goals","目標を検索")}/>
          <GoalFilter {...{statuses,setStatuses,source,setSource,labels}}/>
          <Button onClick={create}>+ {tr("Thêm mục tiêu","Add goal","目標を追加")}</Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {visible.map(({goal:g,items,index,closed,key,status,record})=>{
          if(status==="paused")return <article key={key} className="flex flex-wrap items-center justify-between gap-2 border-t py-3">
            <CardTitle>{g.name} · {labels.paused}</CardTitle>
            <div className={groups}>
              <Button variant="outline" onClick={async()=>{
                if(await ask(tr("Lưu trữ phần đã thực hiện và bỏ lịch còn lại?","Archive past activity and discard the remaining schedule?","残りの予定を破棄しますか？")))save({...j,paused:undefined});
              }}>{labels.archived}</Button>
              <Button disabled={!!j.goal||!items.length} onClick={()=>resume(-1)}>{tr("Xem lại và tiếp tục","Review and resume","確認して再開")}</Button>
            </div>
          </article>;
          if(record&&coaching)return <MemberCoaching key={key} api={coaching} record={record} j={j} today={today} label={labels[status]}/>;
          const result=closed===undefined||index===undefined?undefined:goalStats({...j,body:j.history?.[index]?.review?.body??j.body,goal:g},closed);
          const complete=!!result?.metrics.length&&result.metrics.every(m=>m.ratio===1);
          return <article key={key} className="grid items-center gap-4 border-t py-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className={heading}>{g.name||tr("Chưa đặt tên","Untitled","無題")}</CardTitle>
                <Badge variant={complete?"secondary":"outline"}>{labels[status]}{g.trainerName&&" · PT "+g.trainerName}</Badge>
              </div>
              <CardDescription className="text-xs">{iso(g.start)} → {iso(closed??g.end)}</CardDescription>
              <CardDescription className="break-words text-xs">
                {items.length ? `${items.length} ${tr("giai đoạn",items.length===1?"phase":"phases","フェーズ")} · ${items.map(p=>p.goal).join(" → ")}` : tr("Chưa có giai đoạn","No phases yet","フェーズなし")}
              </CardDescription>
            </div>
              <dl className="flex flex-wrap gap-x-6 gap-y-2">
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
            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              {result&&<div className="flex w-28 items-center gap-2"><Progress className="flex-1" value={result.progress}/><strong>{result.progress}%</strong></div>}
              {status==="scheduled"?<Button size="sm" variant="outline" onClick={edit}>{tr("Sửa mục tiêu","Edit goal","編集")}</Button>:(!complete||g.source==="TRAINER")&&(!readOnly||(status==="draft"&&!j.builder?.editing))&&<Button size="sm" onClick={()=>resume(index)}>{g.source==="TRAINER"?"Sao chép":tr("Tiếp tục","Resume","再開")} →</Button>}
              {status==="draft" && (
                <Button
                  type="button" variant="ghost" size="icon-sm"
                  className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  aria-label={tr("Xóa bản nháp mục tiêu","Delete goal draft","目標の下書きを削除")}
                  title={tr("Xóa bản nháp","Delete draft","下書きを削除")}
                  onClick={async () => {
                    if (!await ask(tr("Xóa bản nháp mục tiêu này? Không thể hoàn tác.","Delete this goal draft? This cannot be undone.","目標の下書きを削除しますか？元に戻せません。"))) return;
                    save(j.builder
                      ? {...j, builder: undefined}
                      : {...j, goalDraft: undefined, pending: undefined, draft: undefined});
                  }}
                >
                  <Trash2 aria-hidden />
                </Button>
              )}
              {index!==undefined&&<Button size="sm" variant="outline" onClick={()=>{show(index);scrollContentToTop()}}>{tr("Xem kết quả","View results","結果を見る")}</Button>}
            </div>
          </article>
        })}
        {!otherCount&&<div className="col-span-full"><EmptyArt text={others.length?tr("Không có mục tiêu phù hợp với bộ lọc.","No goals match these filters.","該当する目標はありません"):tr("Chưa có mục tiêu khác.","No other goals yet.","他の目標はありません")}/></div>}
      </CardContent>
    </Card>}

  </>;
}
