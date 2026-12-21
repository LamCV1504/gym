"use client";

import { QRCodeSVG } from "qrcode.react";
import { QrCode } from "lucide-react";
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { membershipApi } from "../../membership/api";
import { useMembership } from "../../membership/use-membership";
import { useClasses } from "../hooks/use-classes";
import { branches, midnight } from "../schedule";
import { canEnter } from "../attendance";
import { useAppStore } from "@/stores/app-store";

export function TicketPanel({ target }: { target:string }) {
  const { user, mutation, query } = useMembership();
  const { tr } = useClasses();
  const [time, tick] = useState(0);
  const issue = useMutation({mutationFn: () => membershipApi.issue(user!.id,target)});
  const ticket = issue.data;
  useEffect(() => {
    if (!ticket) return;
    const timer = setInterval(() => tick(Date.now()),1000);
    return () => clearInterval(timer);
  },[ticket]);
  const seconds = ticket ? Math.ceil((ticket.expires-time)/1000) : 0;
  return <div className="grid justify-items-center gap-3">
    {ticket && ticket.target === target && ticket.revision === query.data?.revision && seconds > 0 ?
      <>
        <QRCodeSVG value={ticket.code} size={192} marginSize={4} title="FALIZ QR" />
        <strong className="font-mono tracking-widest">{ticket.code}</strong>
        <small>{seconds}s · {tr("Dùng một lần","Single use","一回限り")}</small>
        <Button disabled={mutation.isPending} onClick={() => mutation.mutate({attendance:"scan",target,code:ticket.code})}>
          {tr("Demo: quét mã","Demo: scan","デモ：スキャン")}
        </Button>
      </> :
      <Button disabled={issue.isPending} onClick={() => {tick(Date.now());issue.mutate();}}>
        <QrCode />{tr("Tạo mã QR","Generate QR","QR発行")}
      </Button>}
    {(issue.isError || mutation.isError) && <p role="alert">{tr("Mã không hợp lệ hoặc đã hết hạn.","Invalid or expired code.","無効なコード")}</p>}
  </div>;
}

export function GymCheckIn() {
  const { query:{data:a} } = useMembership();
  const { now,tr } = useClasses();
  const current = useAppStore(s=>s.branchName);
  const [branch,setBranch] = useState(current);
  const [open,setOpen] = useState(false);
  const visit = a?.visits?.find(v=>midnight(v.date)===midnight(now));
  const title = tr("Check-in phòng tập","Gym check-in","ジム受付");
  return <div className="flex shrink-0 items-center gap-2">
    <Button variant="gradient" className="from-[color-mix(in_oklab,var(--primary)_65%,white)] to-primary" aria-label={title} title={title} onClick={()=>setOpen(true)}>
      <QrCode /><span className="hidden @min-[25rem]:inline">{title}</span>
    </Button>
    {visit && <span className="max-w-24 truncate text-sm text-primary-text" title={visit.branch}>✓ {visit.branch}</span>}
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="inset-0 m-auto h-fit max-h-[90dvh] w-[min(24rem,92vw)] space-y-4 rounded-3xl p-6 text-center">
        <DialogTitle className="text-xl font-bold">{title}</DialogTitle>
        <p className="text-sm text-muted-foreground">{tr("Demo · Một lần mỗi ngày, không thay cho điểm danh lớp.","Demo · Once daily, separate from class attendance.","デモ・1日1回、クラス出席とは別です。")}</p>
        {visit ? <strong className="block">✓ {visit.branch}</strong> : a && canEnter(a,now) ?
          <>
            <div className="flex flex-wrap justify-center gap-2">{branches.map(b=><Button key={b} variant={branch===b?"default":"outline"} onClick={()=>setBranch(b)}>{b}</Button>)}</div>
            {open && <TicketPanel key={branch} target={branch}/>}
          </> : <p>{tr("Thẻ không khả dụng","Pass unavailable","利用不可")}</p>}
        <Button variant="outline" onClick={()=>setOpen(false)}>{tr("Đóng","Close","閉じる")}</Button>
      </DialogContent>
    </Dialog>
  </div>;
}
