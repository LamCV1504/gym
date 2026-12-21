import type { Account } from "../membership/catalog";
import { branches, hour, midnight, type Session } from "./schedule";

export const demoTrainer = "Minh Quân";
export const demoMember = "3";
export type Ticket = { code: string; target: string; expires: number; revision: number };
export type AttendanceCommand =
  | { attendance: "scan"; target: string; code: string }
  | { attendance: "present" | "absent" | "trainerCancel"; target: string };

export function canEnter(a: Account, now: number) {
  return !a.frozenAt && a.start <= now && now < a.end &&
    !a.visits?.some(v => midnight(v.date) === midnight(now)) &&
    (a.tier !== "Trial" || (a.visits?.filter(v => v.date >= a.start).length ?? 0) < 5);
}

export function canAttend(a: Account, item: Session, now: number) {
  return !!a.bookings[item.id] && !a.attended?.[item.id] &&
    now >= item.start - hour / 4 && now < item.end;
}

export function validTarget(a: Account, target: string, item: Session | undefined, now: number) {
  return item ? canAttend(a,item,now) : branches.includes(target) && canEnter(a,now);
}

export function mark(a: Account, cmd: AttendanceCommand, item: Session | undefined, now: number) {
  if (cmd.attendance === "scan" && !item && validTarget(a,cmd.target,item,now)) {
    (a.visits ??= []).unshift({date:now,branch:cmd.target});
    return "Gym · " + cmd.target;
  }
  if (!item || !a.bookings[item.id] || a.attended?.[item.id]) throw new Error("Invalid roster");
  const source = a.bookings[item.id];
  if (cmd.attendance === "absent" || cmd.attendance === "trainerCancel") {
    if (cmd.attendance === "absent" ? now < item.end : now >= item.start) throw new Error("Invalid time");
    delete a.bookings[item.id];
  } else {
    if (!canAttend(a,item,now)) throw new Error("Outside attendance window");
    (a.attended ??= {})[item.id] = now;
  }
  const action = cmd.attendance === "scan" ? "present" : cmd.attendance;
  (a.events ??= []).unshift({session:item.id,action,date:now,source});
  return action + " · " + item.name;
}
