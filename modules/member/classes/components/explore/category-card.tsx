import { useState } from "react";
import { labels as bookingLabels, replacement, type BookingCommand } from "../../booking";
import { canAttend } from "../../attendance";
import { TicketPanel } from "../check-in";
import { day, midnight, sessions, cancellationLead } from "../../schedule";
import Link from "@/components/layout/member-link";
import { useMembership } from "../../../membership/use-membership";
import { access } from "../../../membership/catalog";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { format, status, timeRange, type Session } from "../../schedule";
import type { Translate } from "../../hooks/use-classes";

type Props = {
  item: Session; ids: string[]; now: number; locale: string; tr: Translate;
  enabled: boolean; close: () => void; confirm: (command: BookingCommand) => void;
};

export function ClassDetails({ item, ids, now, locale, tr, enabled, close, confirm }: Props) {
  const { query } = useMembership();
  const [moving, setMoving] = useState(false);
  const [choice, choose] = useState<Session>();
  const a = query.data;
  const waiting = a?.waiting?.[item.id] && item.start > now;
  const options = moving && a ? Array.from({length:28},(_,i) => sessions(midnight(now)+day*i,a.changes)).flat()
    .filter(s => replacement(a,item.id,s,now)) : [];
  const source = query.data && access(query.data, item);
  const action = status(item, ids, now);
  const labels = {
    ended: tr("Đã kết thúc","Ended","終了"),
    ongoing: tr("Đang diễn ra","In progress","開催中"),
    cancel: tr("Xác nhận hủy","Confirm cancellation","キャンセルする"),
    locked: tr("Đã quá hạn hủy","Cancellation closed","キャンセル期限切れ"),
    full: tr("Hết chỗ","Full","満席"),
    conflict: tr("Trùng giờ với lớp đã đặt","Booking conflict","予約時間が重複"),
    book: tr("Xác nhận đặt chỗ","Confirm booking","予約する"),
  };
  return (
    <Dialog open onOpenChange={open => { if (!open) close(); }}>
      <DialogContent className="inset-0 m-auto h-fit max-h-[90dvh] w-[min(24rem,92vw)] space-y-3 rounded-3xl p-6 text-sm">
        <DialogTitle className="text-xl font-bold">{item.name}</DialogTitle>
        <p>{format(item.start, locale, {dateStyle:"full"})} · {timeRange(item)}</p>
        <p>{item.branch} · {item.room}</p>
        <p>{item.trainer} · {tr("Chỗ còn lại","Spots left","残席")}: {Math.max(0,item.remaining - Number(ids.includes(item.id)))}</p>
        <p className="text-muted-foreground">{tr("Demo: chỉ hủy trước giờ bắt đầu ít nhất 2 giờ. Đặt chỗ lưu trên thiết bị này.","Demo: cancel at least 2 hours before class. Bookings stay on this device.","デモ：開始2時間前までキャンセル可。予約はこの端末のみ。")}</p>
        {ids.includes(item.id) && <div className="rounded-xl bg-muted p-3">
          <strong>{bookingLabels(tr)[a?.attended?.[item.id] ? now >= item.end ? "completed" : "present" : now >= item.end ? "pending" : "book"]} · #{item.id}</strong>
          {a && canAttend(a,item,now) && <TicketPanel target={item.id} />}
          {now < item.start - 900000 && <p>{tr("QR mở trước lớp 15 phút.","QR opens 15 min before class.","開始15分前からQR発行")}</p>}
          <p>{tr("Nguồn","Source","利用枠")}: {a?.bookings[item.id]}</p>
          <p>{tr("Hạn đổi/hủy","Change by","変更期限")}: {format(item.start-cancellationLead,locale,{dateStyle:"short",timeStyle:"short"})}</p>
        </div>}
        {waiting && <p>{tr("Đang chờ · Chưa giữ lượt","Waiting · No credit held","空席待ち・未消費")}</p>}
        {moving && <div className="space-y-2">
          <strong>{tr("Cùng dịch vụ · 28 ngày tới","Same service · Next 28 days","同一サービス・28日間")}</strong>
          <div className="max-h-56 space-y-1 overflow-auto">
            {!options.length && tr("Không có lịch phù hợp","No matches","空きなし")}
            {options.map(s => <Button key={s.id} className="w-full" variant={choice?.id===s.id?"default":"outline"} onClick={() => choose(s)}>
              {format(s.start,locale,{dateStyle:"short"})} · {timeRange(s)} · {s.branch}
            </Button>)}
          </div>
          {choice && <Button disabled={!enabled || !options.some(s=>s.id===choice.id)} onClick={() => confirm({action:"move",from:item.id,session:choice.id})}>{tr("Xác nhận đổi","Confirm move","変更確定")} · {format(choice.start,locale,{dateStyle:"short",timeStyle:"short"})}</Button>}
        </div>}
        {action === "book" && <p>{!source ? tr("Chưa có quyền lợi hợp lệ vào ngày tập.","No valid benefit on this date.","利用権がありません") : source === "plan" ? tr("Đã bao gồm trong thẻ","Included in plan","プラン対象") : tr("Giữ 1 lượt ","Reserve 1 credit · ","1回分を確保 · ") + item.service}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={close}>{tr("Đóng","Close","閉じる")}</Button>
          {enabled && waiting && <>
            <Button variant="outline" onClick={() => confirm({action:"leave",session:item.id})}>{tr("Rời hàng chờ","Leave waitlist","待機解除")}</Button>
            <Button onClick={() => confirm({action:"promote",session:item.id})}>{tr("Demo: có chỗ trống","Demo: seat released","デモ：空席発生")}</Button>
          </>}
          {enabled && action==="cancel" && <Button variant="outline" onClick={() => setMoving(!moving)}>{tr("Đổi lịch","Reschedule","変更")}</Button>}
          {waiting || moving ? null : enabled && action==="full" && source ?
            <Button onClick={() => confirm({action:"wait",session:item.id})}>{tr("Vào danh sách chờ","Join waitlist","空席待ち")}</Button>
          : enabled && (action === "book" || action === "full") && !source ?
            <Link className="rounded-lg bg-primary px-3 py-2 text-primary-foreground" href={`/${locale}/membership?tab=services&service=${encodeURIComponent(item.service)}&session=${item.id}`}>
              {tr("Xem gói dịch vụ","View packages","サービスを見る")}
            </Link> : enabled && (action === "book" || action === "cancel")
            ? <Button variant={action === "cancel" ? "destructive" : "default"} onClick={() => confirm({action,session:item.id})}>{labels[action]}</Button>
            : <p role="status">{enabled ? labels[action] : tr("Không thể đặt chỗ","Booking unavailable","予約不可")}</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
