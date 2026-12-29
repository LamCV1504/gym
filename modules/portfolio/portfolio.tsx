"use client";

import { createContext, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowUpRight, Building2, Contact, Check, Dumbbell, Users, ArrowLeft } from "lucide-react";

import { GymLogo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { type PreviewData } from "./data";

export const PortfolioData=createContext<PreviewData | null>(null);

function useCopy() {
  const {locale}=useParams<{locale:string}>();
  const tr=(vi:string,en:string,ja:string)=>locale==="vi"?vi:locale==="ja"?ja:en;
  return {locale,tr};
}

export function Portfolio() {
  const {locale,tr}=useCopy();
  const options=[
    {id:"branch-manager",icon:Building2,title:tr("Quản lý chi nhánh","Branch manager","店舗マネージャー"),detail:tr("Quản lý lịch lớp, sức chứa và huấn luyện viên.","Manage classes, capacity and trainers.","クラス・定員・担当者を管理。")},
    {id:"staff",icon:Contact,title:tr("Nhân viên","Staff","スタッフ"),detail:tr("Đón hội viên, theo dõi ca làm và xử lý yêu cầu.","Check in members, review shifts and handle requests.","受付・シフト・問い合わせ対応。")},
    {id:"pt",icon:Users,title:tr("Huấn luyện viên (PT)","Personal trainer (PT)","トレーナー (PT)"),detail:tr("Xem lịch hẹn và theo dõi tiến độ học viên.","Review appointments and track client progress.","予約と担当会員の進捗を確認。")},
    {id:"member",icon:Dumbbell,title:tr("Hội viên","Member","会員"),detail:tr("Ghi nhật ký tập luyện, xem mục tiêu và đặt lớp.","Log workouts, explore goals and book classes.","運動記録・目標・クラス予約。")},
  ];
  return <main className="mx-auto flex min-h-svh max-w-5xl flex-col justify-center gap-8 px-5 py-10">
    <a onClick={()=>{document.cookie="falizDemo=; Path=/; Max-Age=0; SameSite=Lax"}} href={`/${locale}/home`} className="self-start"><GymLogo/></a>
    <div>
      <p className="mb-3 text-xs font-bold uppercase tracking-widest text-primary-text">Portfolio · Demo</p>
      <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{tr("Chọn vai trò trải nghiệm","Choose your role","役割を選択")}</h1>
      <p className="mt-3 text-muted-foreground">{tr("Khám phá FALIZ với dữ liệu mẫu, không cần tài khoản.","Explore FALIZ with sample data. No account needed.","サンプルデータで体験できます。登録は不要です。")}</p>
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      {options.map(({id,icon:Icon,title,detail})=><a key={id} href={"/"+locale+"/demo?role="+id} className="group rounded-3xl border border-border bg-card p-6 transition hover:-translate-y-1 hover:border-primary focus-visible:outline-primary">
        <div className="mb-6 flex items-center justify-between"><span className="rounded-2xl bg-primary/10 p-3 text-primary-text"><Icon/></span><ArrowUpRight className="text-muted-foreground group-hover:text-primary-text"/></div>
        <h2 className="text-xl font-semibold">{title}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{detail}</p>
      </a>)}
    </div>
    <a className="flex items-center gap-2 self-start text-sm hover:text-primary-text" onClick={()=>{document.cookie="falizDemo=; Path=/; Max-Age=0; SameSite=Lax"}} href={`/${locale}/home`}><ArrowLeft size={16}/>{tr("Trang chủ","Home","ホーム")}</a>
  </main>;
}

export function Staff({manager,data}:{manager:boolean;data:PreviewData}) {
  const {tr}=useCopy();
  const storageKey="faliz:portfolio:"+ (manager?"manager":"pt")+":"+new Date().toISOString().slice(0,10);
  const [rows,setRows]=useState<PreviewData["rows"]>(()=>JSON.parse(sessionStorage.getItem(storageKey) || "null") ?? data.rows);
  function toggle(time:string){
    const next=rows.map(r=>r.time!==time?r:{...r,done:!r.done,value:manager?r.value:r.value+(r.done?-1:1)});
    sessionStorage.setItem(storageKey,JSON.stringify(next));
    setRows(next);
  }
  const [pending,setPending]=useState(false);
  const done=rows.filter(r=>r.done).length;
  const booked=rows.reduce((n,r)=>n+r.value,0);
  const capacity=rows.reduce((n,r)=>n+r.total,0);
  const metrics=manager ? [
    [tr("Lớp hôm nay","Classes today","本日のクラス"),rows.length],
    [tr("Chỗ đã đặt","Bookings","予約数"),booked],
    [tr("Tỷ lệ lấp đầy","Occupancy","予約率"),Math.round(booked/capacity*100)+"%"],
  ] : [
    [tr("Lịch hẹn","Appointments","予約"),rows.length],
    [tr("Đã tập","Completed","完了"),done],
    [tr("Còn lại","Remaining","残り"),rows.length-done],
  ];
  return <section className="mx-auto max-w-5xl space-y-7 py-4">
    <div><p className="text-sm text-muted-foreground">{data.branch} · {data.name}</p>
    <h1 className="mt-2 text-3xl font-bold">{manager?tr("Tổng quan chi nhánh","Branch overview","店舗概要"):tr("Lịch huấn luyện","Training schedule","指導スケジュール")}</h1></div>
    <div className="grid grid-cols-3 gap-2 sm:gap-4">{metrics.map(([label,value])=><div key={label} className="rounded-2xl border bg-card p-3 sm:p-5"><p className="text-xs text-muted-foreground sm:text-sm">{label}</p><strong className="mt-2 block text-2xl text-primary-text sm:text-3xl">{value}</strong></div>)}</div>
    <section className="rounded-3xl border bg-card px-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 py-5"><h2 className="text-xl font-semibold">{tr("Hôm nay","Today","今日")}</h2>
        <Button variant="outline" aria-pressed={pending} onClick={()=>setPending(!pending)}>{pending?tr("Xem tất cả","Show all","すべて"):tr("Chưa hoàn thành","Pending","未完了")}</Button>
      </div>
      {rows.filter(r=>!pending||!r.done).map(r=><div key={r.time} className="flex flex-wrap items-center gap-4 border-t py-5">
        <strong className="tabular-nums">{r.time}</strong>
        <div className="min-w-32 flex-1"><h3 className="font-semibold">{r.title}</h3><p className="text-sm text-muted-foreground">{r.detail}</p></div>
        <div className="w-32 text-xs">{r.value}/{r.total} {manager?tr("chỗ","seats","席"):tr("buổi","sessions","回")}<div className="mt-2 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{width:r.value/r.total*100+"%"}}/></div></div>
        <Button variant={r.done?"secondary":"gradient"} aria-pressed={r.done} onClick={()=>toggle(r.time)}>
          {r.done?<><Check/>{tr("Đã hoàn thành","Completed","完了")}</>:manager?tr("Kết thúc lớp","End class","クラス終了"):tr("Ghi nhận buổi tập","Log session","記録")}
        </Button>
      </div>)}
      {pending&&done===rows.length&&<p className="pb-6 text-muted-foreground">{tr("Đã hoàn thành tất cả.","All done.","すべて完了")}</p>}
    </section>
  </section>;
}
