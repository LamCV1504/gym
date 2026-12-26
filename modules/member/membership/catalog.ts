import type { BookingCommand, BookingEvent } from "../classes/booking";
import { day, midnight, type Session } from "../classes/schedule";

export const tiers = ["Trial", "Basic", "Plus", "Elite"] as const;
export type Tier = typeof tiers[number];
export const terms = [1, 3, 6, 12, 24];
export const services = [
  { name: "Yoga", count: 10, days: 60, price: 1000000 },
  { name: "Dance", count: 10, days: 60, price: 900000 },
  { name: "HIIT", count: 10, days: 60, price: 900000 },
  { name: "Pilates", count: 10, days: 60, price: 1500000 },
  { name: "Strength", count: 10, days: 60, price: 1200000 },
  { name: "Core", count: 10, days: 60, price: 900000 },
  { name: "PT 1:1", count: 12, days: 90, price: 6000000 },
  { name: "PT Group", count: 10, days: 90, price: 3000000 },
  { name: "Recovery", count: 5, days: 30, price: 1500000 },
  { name: "Sauna", count: 0, days: 90, price: 900000 },
];
const basic = ["Gym", "Cardio", "Locker"];
const plus = [...basic, "Yoga", "Dance", "HIIT", "Core"];
export const benefits: Record<Tier,string[]> = {
  Trial: ["Gym", "Cardio"], Basic: basic, Plus: plus, Elite: [...plus, "Pilates", "Strength"],
};
export type Pass = { id: string; name: string; count: number; expires: number };
export type Account = {
  changes?: import("../classes/schedule").Changes;
  visits?: { date: number; branch: string }[];
  attended?: Record<string,number>;
  tier: Tier; start: number; end: number; frozenAt: number; trialUsed: boolean;
  events?: BookingEvent[]; waiting?: Record<string, number>;
  passes: Pass[]; bookings: Record<string,string>; revision: number;
  history: { date: number; title: string; amount?: number }[];
};
export type Order = { purchaseId?: string; trainerId?: string; tier?: Tier; months: number; extra?: string };
export type Command = import("../classes/manage").ScheduleCommand | Order | "freeze" | "resume" | BookingCommand | import("../classes/attendance").AttendanceCommand;

export function access(a: Account, item: Session) {
  if (!a.frozenAt && a.start <= item.start && a.end >= item.end && benefits[a.tier].includes(item.service)) return "plan";
  return a.passes.filter(p => p.name === item.service && p.expires >= item.end && balance(a,p) > 0)
    .sort((x,y) => x.expires - y.expires)[0]?.id;
}

export function balance(a: Account, p: Pass) {
  return p.count ? p.count - Object.values(a.bookings).filter(id => id === p.id).length : Infinity;
}

export function quote(a: Account, order: Order, now: number) {
  const { tier, months, extra } = order;
  const product = services.find(s => s.name === extra);
  const active = a.end > now;
  const target = tier ?? (active ? a.tier : undefined);
  if ((!tier && !product) || (extra && !product) || (tier && (!tiers.includes(tier) || !terms.includes(months)))) return null;
  if (tier && (a.frozenAt || (tier === "Trial" && a.trialUsed) || (active && tiers.indexOf(tier) < tiers.indexOf(a.tier)))) return null;
  if (product && target && benefits[target].includes(product.name)) return null;
  const base = tier ? tier === "Trial" ? 150000 : ({ Basic:500000, Plus:800000, Elite:1200000 })[tier] * months : 0;
  const termRate = [0,10,15,20,30][terms.indexOf(months)];
  const discount = tier === "Trial" ? 0 : base * (tier === a.tier && active ? Math.max(termRate, 15) : termRate) / 100;
  const price = product?.price ?? 0;
  const saving = price * (tier ? 0.2 : extra === "Recovery" ? 0.1 : 0);
  const end = new Date((active && a.tier !== "Trial" ? a.end : midnight(now)) + 7 * 3600000);
  const date = end.getUTCDate();
  end.setUTCMonth(end.getUTCMonth() + months + 1, 0);
  end.setUTCDate(Math.min(date, end.getUTCDate()));
  return {
    product, base, price, savings: discount + saving, total: base + price - discount - saving,
    expires: tier === "Trial" ? midnight(now) + 14 * day : end.getTime() - 7 * 3600000,
  };
}
