import { access, type Account } from "../membership/catalog";
import { hour, midnight, sessions, status, type Session } from "./schedule";
import type { Translate } from "./hooks/use-classes";

export type BookingAction = "book" | "cancel" | "wait" | "leave" | "promote" | "move";
export type BookingCommand = { session: string; action: BookingAction; from?: string };
export type BookingEvent = Omit<BookingCommand,"action"> & {
  action: BookingAction | "present" | "absent" | "trainerCancel";
  snapshot?: Session; date: number; source?: string;
};

export function lookup(id: string, a?: Account) {
  if (!/^\d{12,13}$/.test(id)) return undefined;
  return sessions(midnight(Number(id)),a?.changes).find(s => s.id === id);
}

export function labels(tr: Translate) {
  return {
    book: tr("Đã đặt","Confirmed","予約済み"),
    cancel: tr("Đã hủy","Cancelled","キャンセル済み"),
    wait: tr("Đang chờ","Waitlisted","空席待ち"),
    leave: tr("Đã rời hàng chờ","Left waitlist","空席待ち解除"),
    promote: tr("Đã nhận chỗ","Seat confirmed","繰上げ予約"),
    move: tr("Đã đổi lịch","Rescheduled","変更済み"),
    completed: tr("Hoàn thành","Completed","完了"),
    present: tr("Đã điểm danh","Checked in","出席"),
    pending: tr("Chờ điểm danh","Pending attendance","出欠確認待ち"),
    absent: tr("Vắng · Hoàn lượt","No-show · Released","欠席・返却"),
    trainerCancel: tr("PT hủy · Hoàn lượt","Trainer cancelled · Released","トレーナー取消"),
    expired: tr("Hết hạn chờ","Wait expired","待機期限切れ"),
  };
}

export function counts(a: Account, source: string, now: number) {
  const entries = Object.entries(a.bookings).filter(([,id]) => id === source);
  const used = entries.filter(([id]) => a.attended?.[id] && Number(id) + hour <= now).length;
  const returned = (a.events ?? []).filter(e => e.source === source && ["cancel","absent","trainerCancel"].includes(e.action)).length;
  return { held:entries.length-used, used, returned };
}

export function replacement(a: Account, from: string, item: Session, now: number) {
  const old = lookup(from,a);
  if (!old || old.service !== item.service || from === item.id ||
      status(old,Object.keys(a.bookings),now) !== "cancel" || a.waiting?.[item.id]) return;
  const bookings = {...a.bookings};
  delete bookings[from];
  if (status(item,Object.keys(bookings),now) !== "book") return;
  return access({...a,bookings},item);
}

export function applyBooking(a: Account, cmd: BookingCommand, date: number) {
  const item = lookup(cmd.session,a);
  if (!item) throw new Error("Unknown session");
  const { id } = item;
  const waiting = a.waiting ??= {};
  const ids = Object.keys(a.bookings);
  const state = status(item,ids,date);
  let source = a.bookings[id];
  switch (cmd.action) {
    case "move": {
      const next = cmd.from && replacement(a,cmd.from,item,date);
      if (!cmd.from || !next) throw new Error("Invalid replacement");
      delete a.bookings[cmd.from];
      a.bookings[id] = source = next;
      break;
    }
    case "wait":
      if (state !== "full" || waiting[id] || !access(a,item) ||
        status({...item,remaining:1},ids,date) !== "book") throw new Error("Unavailable");
      waiting[id] = date;
      break;
    case "leave":
      if (!waiting[id] || item.start <= date) throw new Error("Not waiting");
      delete waiting[id];
      break;
    case "cancel":
      if (state !== "cancel") throw new Error("Cancellation closed");
      delete a.bookings[id];
      break;
    case "promote":
    case "book": {
      const eligible = cmd.action === "book" ? state === "book" && !waiting[id]
        : waiting[id] && status({...item,remaining:1},ids,date) === "book";
      const next = eligible && access(a,item);
      if (!next) throw new Error("Unavailable");
      delete waiting[id];
      a.bookings[id] = source = next;
      break;
    }
    default: throw new Error("Invalid command");
  }
  (a.events ??= []).unshift({...cmd,date,source});
  return item;
}
