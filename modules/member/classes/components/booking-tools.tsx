"use client";

import Link from "@/components/layout/member-link";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMembership } from "../../membership/use-membership";
import { useClasses, type Translate } from "../hooks/use-classes";
import { labels, lookup, type BookingEvent } from "../booking";
import { format, hour, type Session } from "../schedule";
import type { Account } from "../../membership/catalog";

export const defaults = { service:"", trainer:"", period:"", available:false, included:false };
export function Filters({ items, value, set, tr }: {
  items: Session[]; value: typeof defaults; set: (v:typeof defaults) => void; tr:Translate;
}) {
  const fields = {
    service:[tr("Dịch vụ","Service","サービス"),...new Set(items.map(s => s.service))],
    trainer:[tr("Huấn luyện viên","Trainer","トレーナー"),...new Set(items.map(s => s.trainer))],
    period:[tr("Khung giờ","Time","時間帯"),tr("Sáng","Morning","朝"),tr("Chiều","Afternoon","午後"),tr("Tối","Evening","夕方")],
  };
  return <div className="flex flex-wrap items-center gap-3 text-sm">
    {(["service","trainer","period"] as const).map(key => {
      const options = fields[key];
      return <Select key={key} value={value[key] || "all"} onValueChange={v => set({...value,[key]:v === "all" ? "" : v})}>
        <SelectTrigger aria-label={options[0]}><SelectValue>{key === "period" ? options[Number(value.period)] : value[key] || options[0]}</SelectValue></SelectTrigger>
        <SelectContent>{options.map((text,i) => <SelectItem key={text} value={!i ? "all" : key === "period" ? String(i) : text}>{text}</SelectItem>)}</SelectContent>
      </Select>;
    })}
    <label className="flex items-center gap-2"><Checkbox checked={value.available} onCheckedChange={available => set({...value,available})}/>{tr("Còn chỗ","Available","空きあり")}</label>
    <label className="flex items-center gap-2"><Checkbox checked={value.included} onCheckedChange={included => set({...value,included})}/>{tr("Có quyền lợi","Covered","対象")}</label>
    <Button variant="link" onClick={() => set(defaults)}>{tr("Đặt lại","Reset","リセット")}</Button>
  </div>;
}

function timeline(a:Account, now:number) {
  const events:BookingEvent[] = [...a.events ?? []];
  for (const [session,source] of Object.entries(a.bookings)) {
    const date = Number(session) + hour;
    if (date <= now && a.attended?.[session]) events.push({session,source,date,action:"book"});
  }
  return events.sort((a,b) => b.date-a.date);
}

export function BookingHistory({ compact=false }: { compact?:boolean }) {
  const { query:{data:a} } = useMembership();
  const { now,locale,tr } = useClasses();
  if (!a || !now) return null;
  const names = labels(tr);
  const events = timeline(a,now);
  const upcoming = Object.keys(a.bookings).map(Number).filter(t => t>now && t-now<=24*hour).sort((a,b)=>a-b);
  const stamp = (t:number) => format(t,locale,{dateStyle:"short",timeStyle:"short"});
  return <div className="divide-y text-sm">
    {compact && upcoming.map(t => <Link key={t} href={`/${locale}/classes?session=${t}`} className="block py-3 font-semibold text-primary-text">
      {tr("Sắp đến","Upcoming","予定")} · {lookup(String(t),a)?.name} · {Math.ceil((t-now)/60000)} min
    </Link>)}
    {!events.length && !(compact && upcoming.length) && <p className="py-5">{tr("Chưa có hoạt động","No activity yet","履歴なし")}</p>}
    {events.slice(0,compact ? 6 : undefined).map((event,i) => {
      const item = event.snapshot ?? lookup(event.session,a);
      if (!item) return null;
      const action = event.date === item.end && event.action === "book" ? "completed"
        : event.action === "wait" && now >= item.start && a.waiting?.[item.id] === event.date ? "expired" : event.action;
      return <Link key={i} className="block space-y-1 py-3 hover:text-primary-text" href={`/${locale}/classes?session=${event.session}`}>
        <strong>{names[action]} · {item.name}</strong>
        <p>{event.from && stamp(Number(event.from))+" → "}{stamp(item.start)} · {item.branch}</p>
        <small className="text-muted-foreground">{stamp(event.date)} · {event.source ?? "—"}</small>
      </Link>;
    })}
  </div>;
}

export function BookingBell() {
  const { query:{data} } = useMembership();
  const { now,tr } = useClasses();
  const soon = Object.keys(data?.bookings ?? {}).some(t => Number(t)>now && Number(t)-now<=24*hour);
  return <Popover>
    <PopoverTrigger render={<Button variant="outline" size="icon" />} aria-label={tr("Thông báo","Notifications","通知")} className="relative size-9 rounded-xl bg-card shadow-md sm:size-10">
      <Bell />
      {soon && <span className="absolute right-1 top-1 size-2 rounded-full bg-destructive"/>}
    </PopoverTrigger>
    <PopoverContent align="end" className="max-h-[70dvh] w-[min(21rem,90vw)] overflow-auto p-4">
      <strong>{tr("Thông báo đặt lịch","Booking notifications","予約通知")}</strong>
      <BookingHistory compact />
    </PopoverContent>
  </Popover>;
}
