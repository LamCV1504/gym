import type { Account } from "../membership/catalog";
import { demoTrainer, mark } from "./attendance";
import { lookup } from "./booking";
import { branches, hour, midnight, sessions } from "./schedule";

export const services = ["HIIT", "PT Group", "PT 1:1"];
export type ScheduleCommand =
  | { schedule:"cancel"; target:string }
  | { schedule:"save"; target?:string; start:number; branch:string; service:string; capacity:number };

export function manage(a:Account, cmd:ScheduleCommand, now:number) {
  const old = cmd.target ? lookup(cmd.target,a) : undefined;
  if (cmd.target && (!old || old.trainer !== demoTrainer || old.start <= now || a.attended?.[old.id]))
    throw new Error("Unavailable");
  const changes = a.changes ??= {};
  if (cmd.schedule === "cancel") {
    if (!old) throw new Error("Unknown session");
    if (a.bookings[old.id]) mark(a,{attendance:"trainerCancel",target:old.id},old,now);
    if (a.waiting?.[old.id]) {
      delete a.waiting[old.id];
      (a.events ??= []).unshift({session:old.id,date:now,action:"leave"});
    }
    for (const event of a.events ?? []) if (event.session === old.id) event.snapshot ??= old;
    changes[old.id] = null;
    return "Cancelled · " + old.name;
  }
  const { start,branch,service,capacity } = cmd;
  const date = midnight(start);
  const index = services.indexOf(service);
  if (!Number.isSafeInteger(start) || start <= now || start >= 4102444800000 || start % 60000 ||
      start-date > 23*hour || !branches.includes(branch) || index < 0 ||
      !Number.isSafeInteger(capacity) || capacity < 1 || (index === 2 && capacity !== 1))
    throw new Error("Invalid slot");
  if (old && (a.bookings[old.id] || a.waiting?.[old.id]) &&
      (old.start !== start || old.service !== service || old.branch !== branch))
    throw new Error("Reserved");
  const room = ["Studio B","Zone B","Zone A"][index];
  const end = start + hour;
  // The mock booking key is the start timestamp, unique across branches.
  if (sessions(date,changes).some(s => s.id !== old?.id && (s.start === start ||
      (s.start < end && start < s.end && (s.trainer === demoTrainer || (s.branch === branch && s.room === room))))))
    throw new Error("Conflict");
  if (old) changes[old.id] = null;
  const id = String(start);
  changes[id] = {id,start,end,branch,room,service,name:service,trainer:demoTrainer,
    remaining:capacity,image:index === 2 ? "/gym1.jpg" : "/log-in-background.jpg"};
  return "Schedule · " + service;
}
